use tauri::{
    AppHandle, LogicalSize, Manager, PhysicalPosition, PhysicalSize, WebviewUrl,
    WebviewWindowBuilder,
};

use crate::{
    state::{AppState, Note},
    storage::{list_ids, new_id, read_settings, write_note},
};

pub fn open_note_window(app: &AppHandle, id: &str, bring_to_front: bool) -> tauri::Result<()> {
    let label = format!("note-{id}");
    let settings = read_settings(app);
    if let Some(existing) = app.get_webview_window(&label) {
        existing.unminimize()?;
        if bring_to_front && !settings.always_on_top {
            let _ = existing.set_always_on_top(true);
            existing.set_focus()?;
            let _ = existing.set_always_on_top(false);
        } else {
            existing.set_focus()?;
        }
        return Ok(());
    }
    if bring_to_front {
        if let Ok(mut set) = app.state::<AppState>().focus_on_reveal.lock() {
            set.insert(label.clone());
        }
    }
    let n = app.webview_windows().len() as f64;
    WebviewWindowBuilder::new(app, &label, WebviewUrl::default())
        .title("Stiq")
        .inner_size(300.0, 300.0)
        .min_inner_size(200.0, 150.0)
        .position(120.0 + 28.0 * n, 120.0 + 28.0 * n)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .visible(false)
        .maximizable(false)
        .focused(bring_to_front)
        .always_on_top(settings.always_on_top)
        .build()?;
    Ok(())
}

pub fn open_settings_window(app: &AppHandle) -> tauri::Result<()> {
    if let Some(existing) = app.get_webview_window("settings") {
        existing.unminimize()?;
        existing.set_focus()?;
        return Ok(());
    }
    WebviewWindowBuilder::new(app, "settings", WebviewUrl::App("settings/".into()))
        .title("Stiq Settings")
        .inner_size(420.0, 620.0)
        .resizable(false)
        .maximizable(false)
        .build()?;
    Ok(())
}

pub fn create_note(app: &AppHandle) -> Result<(), String> {
    let id = new_id();
    let settings = read_settings(app);
    let note = Note {
        color: settings.default_color,
        theme: settings.default_theme,
        ..Note::default()
    };
    write_note(app, &id, &note)?;
    open_note_window(app, &id, true).map_err(|e| e.to_string())
}

pub fn show_all_notes(app: &AppHandle) {
    if let Ok(ids) = list_ids(app) {
        if ids.is_empty() {
            let _ = create_note(app);
        }
        for id in ids {
            let _ = open_note_window(app, &id, true);
        }
    }
}

pub fn restore_transient_windows(app: &AppHandle) {
    let entries: Vec<(String, (f64, f64))> = app
        .state::<AppState>()
        .rolled_up
        .lock()
        .map(|mut map| map.drain().collect())
        .unwrap_or_default();
    for (label, (w, h)) in entries {
        if let Some(win) = app.get_webview_window(&label) {
            let _ = win.set_min_size(Some(LogicalSize::new(200.0, 150.0)));
            let _ = win.set_size(LogicalSize::new(w, h));
        }
    }

    let settings = read_settings(app);
    let docked: Vec<(String, (i32, i32, u32, u32))> = app
        .state::<AppState>()
        .docked_bounds
        .lock()
        .map(|mut map| map.drain().collect())
        .unwrap_or_default();
    for (label, (x, y, w, h)) in docked {
        if let Some(win) = app.get_webview_window(&label) {
            let _ = win.set_min_size(Some(LogicalSize::new(200.0, 150.0)));
            let _ = win.set_size(PhysicalSize::new(w, h));
            let _ = win.set_position(PhysicalPosition::new(x, y));
            let _ = win.set_always_on_top(settings.always_on_top);
        }
    }
}
