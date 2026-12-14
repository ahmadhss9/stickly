use tauri::{
    AppHandle, LogicalSize, Manager, PhysicalPosition, PhysicalSize, WebviewUrl,
    WebviewWindowBuilder,
};

use crate::{
    state::{AppState, Note},
    storage::{list_ids, new_id, read_settings, write_note},
};

pub const MIN_NOTE_WIDTH: f64 = 272.0;
pub const MIN_NOTE_HEIGHT: f64 = 160.0;

fn clamp_to_available_monitors(app: &AppHandle, x: i32, y: i32, w: u32, h: u32) -> (i32, i32) {
    let Ok(monitors) = app.available_monitors() else {
        return (x, y);
    };
    if monitors.is_empty() {
        return (x, y);
    }
    let best = monitors
        .iter()
        .find(|m| {
            let area = m.work_area();
            let left = area.position.x;
            let top = area.position.y;
            let right = left + area.size.width as i32;
            let bottom = top + area.size.height as i32;
            x >= left - 64 && x < right && y >= top - 32 && y < bottom
        })
        .or_else(|| monitors.first());
    let Some(mon) = best else {
        return (x, y);
    };
    let area = mon.work_area();
    let left = area.position.x;
    let top = area.position.y;
    let max_x = (left + area.size.width as i32 - w as i32).max(left);
    let max_y = (top + area.size.height as i32 - h as i32).max(top);
    (x.clamp(left, max_x), y.clamp(top, max_y))
}

pub fn attach_note_focus_listener(win: &tauri::WebviewWindow, app: &AppHandle, id: &str) {
    let app_handle = app.clone();
    let label = format!("note-{id}");
    win.on_window_event(move |event| {
        if let tauri::WindowEvent::Focused(true) = event {
            let is_docked = app_handle
                .state::<AppState>()
                .docked_bounds
                .lock()
                .ok()
                .map(|m| m.contains_key(&label))
                .unwrap_or(false);
            if !is_docked {
                if let Some(w) = app_handle.get_webview_window(&label) {
                    if !w.is_minimized().unwrap_or(false) {
                        ensure_window_on_screen(&app_handle, &w);
                    }
                }
            }
        }
    });
}

pub fn ensure_window_on_screen(app: &AppHandle, win: &tauri::WebviewWindow) {
    let (Ok(pos), Ok(size)) = (win.outer_position(), win.outer_size()) else {
        return;
    };
    let w = size.width.max(272) as i32;
    let h = size.height.max(160) as i32;
    let mut visible_on_monitor = false;
    if pos.x > -10_000 && pos.y > -10_000 {
        if let Ok(monitors) = app.available_monitors() {
            for m in monitors {
                let area = m.work_area();
                let m_left = area.position.x;
                let m_top = area.position.y;
                let m_right = m_left + area.size.width as i32;
                let m_bottom = m_top + area.size.height as i32;
                let overlap_x = (pos.x + w).min(m_right) - pos.x.max(m_left);
                let overlap_y = (pos.y + h).min(m_bottom) - pos.y.max(m_top);
                if overlap_x >= 48 && overlap_y >= 48 {
                    visible_on_monitor = true;
                    break;
                }
            }
        } else {
            visible_on_monitor = true;
        }
    }
    if !visible_on_monitor {
        let (cx, cy) = clamp_to_available_monitors(app, pos.x, pos.y, w as u32, h as u32);
        let _ = win.set_position(PhysicalPosition::new(cx, cy));
    }
}

pub fn open_note_window(app: &AppHandle, id: &str, bring_to_front: bool) -> tauri::Result<()> {
    let label = format!("note-{id}");
    let settings = read_settings(app);
    if let Some(existing) = app.get_webview_window(&label) {
        existing.unminimize()?;
        let is_docked = app
            .state::<AppState>()
            .docked_bounds
            .lock()
            .ok()
            .map(|m| m.contains_key(&label))
            .unwrap_or(false);
        if !is_docked {
            ensure_window_on_screen(app, &existing);
        }
        if bring_to_front && !settings.always_on_top && !is_docked {
            let _ = existing.set_always_on_top(true);
            existing.set_focus()?;
            let _ = existing.set_always_on_top(false);
        } else {
            if is_docked {
                let _ = existing.set_always_on_top(true);
            }
            existing.set_focus()?;
        }
        return Ok(());
    }
    if bring_to_front {
        if let Ok(mut set) = app.state::<AppState>().focus_on_reveal.lock() {
            set.insert(label.clone());
        }
    }
    let step = (app.webview_windows().len() % 10) as f64;
    let win = WebviewWindowBuilder::new(app, &label, WebviewUrl::default())
        .title("Stiq")
        .inner_size(300.0, 300.0)
        .min_inner_size(MIN_NOTE_WIDTH, MIN_NOTE_HEIGHT)
        .position(120.0 + 28.0 * step, 120.0 + 28.0 * step)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .visible(false)
        .maximizable(false)
        .focused(bring_to_front)
        .always_on_top(settings.always_on_top)
        .build()?;
    attach_note_focus_listener(&win, app, id);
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
            let _ = win.set_min_size(Some(LogicalSize::new(MIN_NOTE_WIDTH, MIN_NOTE_HEIGHT)));
            let _ = win.set_size(LogicalSize::new(w.max(MIN_NOTE_WIDTH), h.max(MIN_NOTE_HEIGHT)));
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
            let (cx, cy) = clamp_to_available_monitors(app, x, y, w, h);
            let _ = win.set_min_size(Some(LogicalSize::new(MIN_NOTE_WIDTH, MIN_NOTE_HEIGHT)));
            let _ = win.set_size(PhysicalSize::new(w, h));
            let _ = win.set_position(PhysicalPosition::new(cx, cy));
            let _ = win.set_always_on_top(settings.always_on_top);
            let _ = win.set_skip_taskbar(false);
        }
    }
}
