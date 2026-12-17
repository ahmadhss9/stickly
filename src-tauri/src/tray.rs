use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager,
};
use tauri_plugin_autostart::ManagerExt;

use crate::{
    state::AppState,
    storage::{read_settings, write_settings},
    windows::{
        create_note, flush_notes, open_settings_window, restore_transient_windows, show_all_notes,
    },
};

pub fn setup_tray(app: &tauri::App) -> tauri::Result<()> {
    let autostart_enabled = app.autolaunch().is_enabled().unwrap_or(false);
    let new_i = MenuItem::with_id(app, "new", "New note", true, None::<&str>)?;
    let show_i = MenuItem::with_id(app, "show", "Show all notes", true, None::<&str>)?;
    let autostart_i = CheckMenuItem::with_id(
        app,
        "autostart",
        "Launch at login",
        true,
        autostart_enabled,
        None::<&str>,
    )?;
    if let Ok(mut guard) = app.state::<AppState>().autostart_item.lock() {
        *guard = Some(autostart_i.clone());
    }
    let settings_i = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
    let quit_i = MenuItem::with_id(app, "quit", "Quit Stiq", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&new_i, &show_i, &autostart_i, &settings_i, &quit_i])?;

    crate::update::remember_tray_menu(app.handle(), &menu);
    let mut tray = TrayIconBuilder::new();
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray
        .tooltip("Stiq")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "new" => {
                let app = app.clone();
                tauri::async_runtime::spawn(async move {
                    let _ = create_note(&app);
                });
            }
            "show" => {
                let app = app.clone();
                tauri::async_runtime::spawn(async move {
                    show_all_notes(&app);
                });
            }
            "autostart" => {
                let auto = app.autolaunch();
                let currently = auto.is_enabled().unwrap_or(false);
                let next = !currently;
                let res = if next { auto.enable() } else { auto.disable() };
                if res.is_ok() {
                    if let Ok(guard) = app.state::<AppState>().autostart_item.lock() {
                        if let Some(item) = guard.as_ref() {
                            let _ = item.set_checked(next);
                        }
                    }
                    let mut s = read_settings(app);
                    s.launch_at_login = next;
                    let _ = write_settings(app, &s);
                    let _ = app.emit("settings-changed", &s);
                } else if let Ok(guard) = app.state::<AppState>().autostart_item.lock() {
                    if let Some(item) = guard.as_ref() {
                        let _ = item.set_checked(currently);
                    }
                }
            }
            "settings" | "update" => {
                let app = app.clone();
                tauri::async_runtime::spawn(async move {
                    let _ = open_settings_window(&app);
                });
            }
            "quit" => {
                let app = app.clone();
                std::thread::spawn(move || {
                    flush_notes(&app);
                    restore_transient_windows(&app);
                    app.exit(0);
                });
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle().clone();
                tauri::async_runtime::spawn(async move {
                    show_all_notes(&app);
                });
            }
        })
        .build(app)?;

    Ok(())
}
