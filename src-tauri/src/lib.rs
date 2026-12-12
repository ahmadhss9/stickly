use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, time::{SystemTime, UNIX_EPOCH}};
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_window_state::{Builder as WindowStateBuilder, StateFlags};


#[derive(Serialize, Deserialize)]
#[serde(default)]
struct Note{
    text: String,
    color: String,
}

impl Default for Note {
    fn default() -> Self {
        Note {
            text: String::new(),
            color: "yellow".into(),
        }
    }
}

fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.chars().all(|c| c.is_ascii_alphanumeric())
}

fn new_id() -> String {
    let ms = SystemTime::now()
        .duration_since (UNIX_EPOCH)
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
        existing.set_focus()?;
        return Ok(());
    }
    let n = app.webview_windows().len() as f64;
    WebviewWindowBuilder::new(app, &label, WebviewUrl::default())
        .title("Stiq")
        .inner_size(300.0, 300.0)
        .min_inner_size(200.0, 150.0)
        .position(120.0 + 28.0 * n, 120.0 + 28.0 *n)
        .decorations(false)
        .always_on_top(false)
        .build()?;
    Ok(())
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
    let id = new_id();
    write_note(&app, &id, &Note::default())?;
    open_note_window(&app, &id).map_err(|e| e.to_string()) 
}

#[tauri::command]
fn delete_note(app: AppHandle, id: String) -> Result<(), String> {
    let path = note_file(&app, &id)?;
    if path.exists() {
        fs::remove_file(&path).map_err(|e| e.to_string())?;
    }
    Ok(())
}


#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(
            WindowStateBuilder::default()
                .with_state_flags(StateFlags::POSITION | StateFlags::SIZE)
                .build(),
        )
        .setup(|app| {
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
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![load_note, save_note, new_note, delete_note])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");

    
}

