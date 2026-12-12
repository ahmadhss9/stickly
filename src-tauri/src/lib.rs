use tauri_plugin_window_state::{Builder as WindowStateBuilder, StateFlags};
use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use tauri::{AppHandle, Manager};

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

fn note_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("note.json"))
}

#[tauri::command]
fn load_note(app: AppHandle) -> Result<Note, String> {
    let path = note_path(&app)?;
    if !path.exists() {
        return Ok(Note::default());
    }
    let raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    serde_json::from_str(&raw).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_note(app: AppHandle, note: Note) -> Result<(), String> {
    let path = note_path(&app)?;
    let tmp = path.with_extension("json.tmp");
    let json = serde_json::to_string(&note).map_err(|e| e.to_string())?;
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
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
        .invoke_handler(tauri::generate_handler![load_note, save_note])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");

    
}

