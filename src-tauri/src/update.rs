//! In-app updates. Stiq looks for a new version once a day and installs it only when the user asks.
//! The check downloads a small public file and sends nothing about the user or their notes.

use std::{
    sync::Mutex,
    time::{Duration, SystemTime},
};

use serde::Serialize;
use tauri::{
    menu::{Menu, MenuItem},
    AppHandle, Emitter, Manager,
};
use tauri_plugin_updater::{Update, UpdaterExt};
use tauri_plugin_window_state::{AppHandleExt, StateFlags};

use crate::{
    storage::read_settings,
    windows::{flush_notes, restore_transient_windows},
};

const FIRST_CHECK: Duration = Duration::from_secs(20);
const CHECK_EVERY: Duration = Duration::from_secs(24 * 60 * 60);

#[derive(Default)]
pub struct UpdateState {
    enabled: Mutex<bool>,
    found: Mutex<Option<Update>>,
    menu: Mutex<Option<Menu<tauri::Wry>>>,
    menu_item: Mutex<Option<MenuItem<tauri::Wry>>>,
    installing: Mutex<bool>,
}

#[derive(Serialize, Clone)]
pub struct UpdateStatus {
    /// False for builds without an update key and for the Microsoft Store version.
    supported: bool,
    current: String,
    available: Option<String>,
    notes: Option<String>,
}

/// Turns updates on when this build carries an update key and the Store isn't in charge of updates.
pub fn setup(app: &AppHandle) -> tauri::Result<()> {
    let has_key = app
        .config()
        .plugins
        .0
        .get("updater")
        .and_then(|c| c.get("pubkey"))
        .and_then(|k| k.as_str())
        .is_some_and(|k| !k.trim().is_empty());
    if !has_key || is_store_package() {
        return Ok(());
    }
    app.plugin(tauri_plugin_updater::Builder::new().build())?;
    if let Ok(mut enabled) = app.state::<UpdateState>().enabled.lock() {
        *enabled = true;
    }
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(FIRST_CHECK);
        let mut last: Option<SystemTime> = None;
        loop {
            // Wall-clock time, so a laptop that slept for a day still checks when it wakes.
            let due = last
                .and_then(|t| t.elapsed().ok())
                .is_none_or(|passed| passed >= CHECK_EVERY);
            if due && read_settings(&app).check_updates {
                // Offline is normal for Stiq: stay quiet and try again in an hour.
                if tauri::async_runtime::block_on(find(&app)).is_ok() {
                    last = Some(SystemTime::now());
                }
            }
            std::thread::sleep(Duration::from_secs(60 * 60));
        }
    });
    Ok(())
}

/// Lets the tray menu grow an "Update to …" entry once a new version is found.
pub fn remember_tray_menu(app: &AppHandle, menu: &Menu<tauri::Wry>) {
    if let Ok(mut guard) = app.state::<UpdateState>().menu.lock() {
        *guard = Some(menu.clone());
    }
}

fn status(app: &AppHandle) -> UpdateStatus {
    let state = app.state::<UpdateState>();
    let found = state.found.lock().ok().and_then(|g| g.clone());
    UpdateStatus {
        supported: state.enabled.lock().map(|g| *g).unwrap_or(false),
        current: app.package_info().version.to_string(),
        available: found.as_ref().map(|u| u.version.clone()),
        notes: found.and_then(|u| u.body).filter(|n| !n.trim().is_empty()),
    }
}

async fn find(app: &AppHandle) -> Result<UpdateStatus, String> {
    let handle = app.clone();
    let update = app
        .updater_builder()
        .timeout(Duration::from_secs(20))
        // Runs right before the app closes for the installer: the same tidy-up as Quit.
        .on_before_exit(move || tidy_up(&handle))
        .build()
        .map_err(|e| e.to_string())?
        .check()
        .await
        .map_err(|e| e.to_string())?;
    if let Ok(mut guard) = app.state::<UpdateState>().found.lock() {
        *guard = update;
    }
    let status = status(app);
    if let Some(version) = &status.available {
        show_in_tray(app, version);
    }
    let _ = app.emit("update-status", &status);
    Ok(status)
}

/// Saves what was just typed and puts docked notes back to full size, as Quit does.
///
/// Saving window positions locks them while it asks the main thread for each window, and the main
/// thread wants the same lock whenever a window moves. From any other thread that never ends.
fn tidy_up(app: &AppHandle) {
    // Out of sight first, so nothing can be typed after the last save.
    for (_, window) in app.webview_windows() {
        let _ = window.hide();
    }
    flush_notes(app);
    let (done, wait) = std::sync::mpsc::channel();
    let handle = app.clone();
    let queued = app.run_on_main_thread(move || {
        restore_transient_windows(&handle);
        let _ = handle.save_window_state(StateFlags::POSITION | StateFlags::SIZE);
        handle.cleanup_before_exit();
        let _ = done.send(());
    });
    if queued.is_ok() {
        let _ = wait.recv_timeout(Duration::from_secs(5));
    }
}

fn show_in_tray(app: &AppHandle, version: &str) {
    let text = format!("Update to Stiq {version}");
    let state = app.state::<UpdateState>();
    let (Ok(mut item), Ok(menu)) = (state.menu_item.lock(), state.menu.lock()) else {
        return;
    };
    if let Some(existing) = item.as_ref() {
        let _ = existing.set_text(text);
    } else if let Some(menu) = menu.as_ref() {
        if let Ok(new) = MenuItem::with_id(app, "update", text, true, None::<&str>) {
            if menu.prepend(&new).is_ok() {
                *item = Some(new);
            }
        }
    }
}

#[tauri::command]
pub fn update_status(app: AppHandle) -> UpdateStatus {
    status(&app)
}

#[tauri::command]
pub async fn check_for_update(app: AppHandle) -> Result<UpdateStatus, String> {
    if !status(&app).supported {
        return Err("updates are not available in this version".into());
    }
    find(&app).await
}

/// Downloads the new version, checks its signature, saves the notes, then hands over to the
/// installer, which reopens Stiq.
#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<(), String> {
    let state = app.state::<UpdateState>();
    let update = state
        .found
        .lock()
        .ok()
        .and_then(|g| g.clone())
        .ok_or("there is no update to install")?;
    {
        let mut installing = state.installing.lock().map_err(|e| e.to_string())?;
        if *installing {
            return Ok(());
        }
        *installing = true;
    }
    let result = download_and_install(&app, update).await;
    if let Ok(mut installing) = state.installing.lock() {
        *installing = false;
    }
    result
}

async fn download_and_install(app: &AppHandle, update: Update) -> Result<(), String> {
    let mut done = 0usize;
    let mut last_percent = None;
    let progress = app.clone();
    let bytes = update
        .download(
            move |chunk, total| {
                done += chunk;
                let percent = total.filter(|t| *t > 0).map(|t| (done as u64 * 100 / t).min(100));
                if percent != last_percent {
                    last_percent = percent;
                    let _ = progress.emit("update-progress", percent);
                }
            },
            || {},
        )
        .await
        .map_err(|e| e.to_string())?;

    let app = app.clone();
    tauri::async_runtime::spawn_blocking(move || {
        // On Windows a successful install ends this process. Getting past it means another system,
        // or an installer that was blocked after the tidy-up: reopen Stiq either way.
        if let Err(e) = update.install(bytes) {
            eprintln!("could not install the update: {e}");
        }
        app.restart();
    })
    .await
    .map_err(|e| e.to_string())
}

#[cfg(windows)]
fn is_store_package() -> bool {
    const APPMODEL_ERROR_NO_PACKAGE: i32 = 15700;
    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn GetCurrentPackageFullName(length: *mut u32, name: *mut u16) -> i32;
    }
    let mut length = 0u32;
    unsafe { GetCurrentPackageFullName(&mut length, std::ptr::null_mut()) != APPMODEL_ERROR_NO_PACKAGE }
}

#[cfg(not(windows))]
fn is_store_package() -> bool {
    false
}
