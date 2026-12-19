use std::fs;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_opener::OpenerExt;

use crate::{
    state::{AppState, Note, NoteStatus},
    storage::{list_ids, new_id, note_file, read_note, read_settings, write_note},
    windows::{flush_notes, open_note_window, open_settings_window},
};

const CHANGE_EVENT: &str = "library-changed";

#[derive(serde::Serialize)]
pub struct Entry {
    id: String,
    #[serde(flatten)]
    note: Note,
    updated_at: u64,
}

#[derive(serde::Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Change {
    Pin { pinned: bool },
    Move { status: NoteStatus },
    Label { collection: String },
    Purge,
}

pub fn notify(app: &AppHandle) {
    let _ = app.emit(CHANGE_EVENT, ());
}

#[tauri::command]
pub async fn list_notes(app: AppHandle) -> Result<Vec<Entry>, String> {
    Ok(list_ids(&app)?
        .into_iter()
        .filter_map(|id| {
            let note = read_note(&app, &id)?;
            let path = note_file(&app, &id).ok()?;
            let updated_at = fs::metadata(path)
                .ok()
                .and_then(|info| info.modified().ok())
                .and_then(|time| time.duration_since(std::time::UNIX_EPOCH).ok())
                .map_or(0, |duration| duration.as_secs());
            Some(Entry {
                id,
                note,
                updated_at,
            })
        })
        .collect())
}

#[tauri::command]
pub async fn open_library_note(app: AppHandle, id: String) -> Result<(), String> {
    let note = read_note(&app, &id).ok_or("Note could not be found.")?;
    if note.status == NoteStatus::Trashed {
        return Err("Restore this note before opening it.".into());
    }
    open_note_window(&app, &id, true).map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn show_note_settings(app: AppHandle) -> Result<(), String> {
    open_settings_window(&app).map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn create_library_note(
    app: AppHandle,
    color: Option<String>,
    collection: Option<String>,
) -> Result<(), String> {
    let settings = read_settings(&app);
    let id = new_id();
    let note = Note {
        color: color.unwrap_or(settings.default_color),
        theme: settings.default_theme,
        collection: normalize_collection(collection.unwrap_or_default())?,
        ..Note::default()
    };
    write_note(&app, &id, &note)?;
    notify(&app);
    open_note_window(&app, &id, true).map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn change_library_note(app: AppHandle, id: String, change: Change) -> Result<(), String> {
    let moves_to_trash = matches!(
        change,
        Change::Move {
            status: NoteStatus::Trashed
        }
    );
    if moves_to_trash && app.get_webview_window(&format!("note-{id}")).is_some() {
        let handle = app.clone();
        tauri::async_runtime::spawn_blocking(move || flush_notes(&handle))
            .await
            .map_err(|error| error.to_string())?;
    }
    change_note(&app, &id, change)?;
    if moves_to_trash {
        if let Some(window) = app.get_webview_window(&format!("note-{id}")) {
            window.destroy().map_err(|error| error.to_string())?;
        }
    }
    Ok(())
}

fn normalize_collection(collection: String) -> Result<String, String> {
    let normalized = collection.split_whitespace().collect::<Vec<_>>().join(" ");
    if normalized.chars().count() > 40 {
        return Err("Collection names can contain up to 40 characters.".into());
    }
    Ok(normalized)
}

pub fn change_note(app: &AppHandle, id: &str, change: Change) -> Result<(), String> {
    let state = app.state::<AppState>();
    let lock = state
        .note_writes
        .lock()
        .map_err(|error| error.to_string())?;
    let mut note = read_note(app, id).ok_or("Note could not be found.")?;
    match change {
        Change::Pin { pinned } => note.pinned = pinned,
        Change::Move { status } => {
            note.status = status;
            if status == NoteStatus::Trashed {
                let label = format!("note-{id}");
                note.dock_side = None;
                note.undocked_bounds = None;
                if let Ok(mut bounds) = state.docked_bounds.lock() {
                    bounds.remove(&label);
                }
                if let Ok(mut slots) = state.tab_slots.lock() {
                    slots.remove(&label);
                }
                if let Ok(mut rolled_up) = state.rolled_up.lock() {
                    rolled_up.remove(&label);
                }
                if let Ok(mut pending) = state.focus_on_reveal.lock() {
                    pending.remove(&label);
                }
            }
        }
        Change::Label { collection } => note.collection = normalize_collection(collection)?,
        Change::Purge => {
            if note.status != NoteStatus::Trashed {
                return Err("Move this note to Trash first.".into());
            }
            fs::remove_file(note_file(app, id)?).map_err(|error| error.to_string())?;
            drop(lock);
            notify(app);
            return Ok(());
        }
    }
    write_note(app, id, &note)?;
    drop(lock);
    notify(app);
    Ok(())
}

#[tauri::command]
pub fn open_author_profile(app: AppHandle) -> Result<(), String> {
    app.opener()
        .open_url("https://github.com/ahmadhss9", None::<&str>)
        .map_err(|error| error.to_string())
}
