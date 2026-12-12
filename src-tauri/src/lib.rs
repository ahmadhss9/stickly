use serde::{Deserialize, Serialize};
use std::{
    fs,
    path::PathBuf,
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, RunEvent, WebviewUrl, WebviewWindowBuilder,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_window_state::{Builder as WindowStateBuilder, StateFlags};

#[derive(Serialize, Deserialize)]
#[serde(default)]
struct Note {
    text: String,
    color: String,
    theme: String,
}

impl Default for Note {
    fn default() -> Self {
        Note {
            text: String::new(),
            color: "yellow".into(),
            theme: "classic".into(),
        }
    }
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
struct Settings {
    default_color: String,
    default_theme: String,
    font_size: u16,
    always_on_top: bool,
    animations: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Settings {
            default_color: "butter".into(),
            default_theme: "classic".into(),
            font_size: 15,
            always_on_top: false,
            animations: true,
        }
    }
}

fn settings_file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("settings.json"))
}

fn read_settings(app: &AppHandle) -> Settings {
    settings_file(app)
        .ok()
        .filter(|p| p.exists())
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|raw| serde_json::from_str(&raw).ok())
        .unwrap_or_default()
}

fn write_settings(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    let path = settings_file(app)?;
    let tmp = path.with_extension("json.tmp");
    let json = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.chars().all(|c| c.is_ascii_alphanumeric())
}

fn new_id() -> String {
    let ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    format!("{ms:x}")
}

fn notes_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("notes");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

fn note_file(app: &AppHandle, id: &str) -> Result<PathBuf, String> {
    if !valid_id(id) {
        return Err("invalid note id".into());
    }
    Ok(notes_dir(app)?.join(format!("{id}.json")))
}

fn list_ids(app: &AppHandle) -> Result<Vec<String>, String> {
    let mut ids = Vec::new();
    for entry in fs::read_dir(notes_dir(app)?).map_err(|e| e.to_string())? {
        let path = entry.map_err(|e| e.to_string())?.path();
        if path.extension().and_then(|e| e.to_str()) == Some("json") {
            if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
                if valid_id(stem) {
                    ids.push(stem.to_string());
                }
            }
        }
    }
    Ok(ids)
}

fn write_note(app: &AppHandle, id: &str, note: &Note) -> Result<(), String> {
    let path = note_file(app, id)?;
    let tmp = path.with_extension("json.tmp");
    let json = serde_json::to_string(note).map_err(|e| e.to_string())?;
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

fn open_note_window(app: &AppHandle, id: &str) -> tauri::Result<()> {
    let label = format!("note-{id}");
    if let Some(existing) = app.get_webview_window(&label) {
        existing.unminimize()?;
        existing.set_focus()?;
        return Ok(());
    }
    let settings = read_settings(app);
    let n = app.webview_windows().len() as f64;
    WebviewWindowBuilder::new(app, &label, WebviewUrl::default())
        .title("Stiq")
        .inner_size(300.0, 300.0)
        .min_inner_size(200.0, 150.0)
        .position(120.0 + 28.0 * n, 120.0 + 28.0 * n)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .always_on_top(settings.always_on_top)
        .build()?;
    Ok(())
}

fn open_settings_window(app: &AppHandle) -> tauri::Result<()> {
    if let Some(existing) = app.get_webview_window("settings") {
        existing.unminimize()?;
        existing.set_focus()?;
        return Ok(());
    }
    WebviewWindowBuilder::new(app, "settings", WebviewUrl::App("settings".into()))
        .title("Stiq Settings")
        .inner_size(380.0, 440.0)
        .resizable(false)
        .build()?;
    Ok(())
}

fn create_note(app: &AppHandle) -> Result<(), String> {
    let id = new_id();
    let settings = read_settings(app);
    let note = Note {
        text: String::new(),
        color: settings.default_color,
        theme: settings.default_theme,
    };
    write_note(app, &id, &note)?;
    open_note_window(app, &id).map_err(|e| e.to_string())
}

fn show_all_notes(app: &AppHandle) {
    if let Ok(ids) = list_ids(app) {
        if ids.is_empty() {
            let _ = create_note(app);
        }
        for id in ids {
            let _ = open_note_window(app, &id);
        }
    }
}

#[tauri::command]
fn load_note(app: AppHandle, id: String) -> Result<Note, String> {
    let path = note_file(&app, &id)?;
    if !path.exists() {
        return Ok(Note::default());
    }
    let raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    serde_json::from_str(&raw).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_note(app: AppHandle, id: String, note: Note) -> Result<(), String> {
    write_note(&app, &id, &note)
}

#[tauri::command]
async fn new_note(app: AppHandle) -> Result<(), String> {
    create_note(&app)
}

#[tauri::command]
fn delete_note(app: AppHandle, id: String) -> Result<(), String> {
    let path = note_file(&app, &id)?;
    if path.exists() {
        fs::remove_file(&path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn get_settings(app: AppHandle) -> Settings {
    read_settings(&app)
}

#[tauri::command]
fn set_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    write_settings(&app, &settings)?;
    for (label, win) in app.webview_windows() {
        if label.starts_with("note-") {
            let _ = win.set_always_on_top(settings.always_on_top);
        }
    }
    app.emit("settings-changed", &settings)
        .map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let new_note_shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyN);

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(
            WindowStateBuilder::default()
                .with_state_flags(StateFlags::POSITION | StateFlags::SIZE)
                .build(),
        )
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(move |app, shortcut, event| {
                    if shortcut == &new_note_shortcut && event.state() == ShortcutState::Pressed {
                        let app = app.clone();
                        tauri::async_runtime::spawn(async move {
                            let _ = create_note(&app);
                        });
                    }
                })
                .build(),
        )
        .setup(move |app| {
            let handle = app.handle().clone();
            let mut ids = list_ids(&handle)?;

            let old = handle.path().app_data_dir()?.join("note.json");
            if old.exists() && ids.is_empty() {
                let id = new_id();
                fs::rename(&old, note_file(&handle, &id)?)?;
                ids.push(id);
            }

            if ids.is_empty() {
                let id = new_id();
                write_note(&handle, &id, &Note::default())?;
                ids.push(id);
            }

            for id in ids {
                open_note_window(&handle, &id)?;
            }

            if let Err(e) = app.global_shortcut().register(new_note_shortcut) {
                eprintln!("could not register Ctrl+Alt+N: {e}");
            }

            let new_i = MenuItem::with_id(app, "new", "New note", true, None::<&str>)?;
            let show_i = MenuItem::with_id(app, "show", "Show all notes", true, None::<&str>)?;
            let settings_i = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit Stiq", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&new_i, &show_i, &settings_i, &quit_i])?;

            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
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
                    "settings" => {
                        let app = app.clone();
                        tauri::async_runtime::spawn(async move {
                            let _ = open_settings_window(&app);
                        });
                    }
                    "quit" => app.exit(0),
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
        })
        .invoke_handler(tauri::generate_handler![
            load_note,
            save_note,
            new_note,
            delete_note,
            get_settings,
            set_settings
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|_app, event| {
            if let RunEvent::ExitRequested { api, code, .. } = event {
                if code.is_none() {
                    api.prevent_exit();
                }
            }
        });
}