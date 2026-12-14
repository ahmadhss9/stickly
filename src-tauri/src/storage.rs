use std::{
    fs,
    path::{Path, PathBuf},
    sync::atomic::{AtomicU64, Ordering},
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::{AppHandle, Manager};

use crate::state::{Note, Settings};

static SEQ: AtomicU64 = AtomicU64::new(0);

fn write_atomic(path: &Path, content: &str) -> Result<(), String> {
    let seq = SEQ.fetch_add(1, Ordering::Relaxed);
    let tmp = path.with_extension(format!("json.{seq}.tmp"));
    if let Err(e) = fs::write(&tmp, content) {
        let _ = fs::remove_file(&tmp);
        return Err(e.to_string());
    }
    if let Err(e) = fs::rename(&tmp, path) {
        let _ = fs::remove_file(&tmp);
        return Err(e.to_string());
    }
    Ok(())
}

fn settings_file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("settings.json"))
}

pub fn read_settings(app: &AppHandle) -> Settings {
    settings_file(app)
        .ok()
        .filter(|p| p.exists())
        .and_then(|p| fs::read_to_string(p).ok())
        .and_then(|raw| serde_json::from_str(&raw).ok())
        .unwrap_or_default()
}

pub fn write_settings(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    let path = settings_file(app)?;
    let json = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    write_atomic(&path, &json)
}

pub fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= 64 && id.chars().all(|c| c.is_ascii_alphanumeric())
}

pub fn new_id() -> String {
    let ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let seq = SEQ.fetch_add(1, Ordering::Relaxed) & 0xfff;
    format!("{ms:x}{seq:03x}")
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

pub fn note_file(app: &AppHandle, id: &str) -> Result<PathBuf, String> {
    if !valid_id(id) {
        return Err("invalid note id".into());
    }
    Ok(notes_dir(app)?.join(format!("{id}.json")))
}

pub fn list_ids(app: &AppHandle) -> Result<Vec<String>, String> {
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

pub fn read_note(app: &AppHandle, id: &str) -> Option<Note> {
    let path = note_file(app, id).ok()?;
    let raw = fs::read_to_string(path).ok()?;
    serde_json::from_str::<Note>(&raw).ok()
}

pub fn write_note(app: &AppHandle, id: &str, note: &Note) -> Result<(), String> {
    let path = note_file(app, id)?;
    let json = serde_json::to_string(note).map_err(|e| e.to_string())?;
    write_atomic(&path, &json)
}

#[cfg(test)]
mod tests {
    use super::{new_id, valid_id};
    use std::collections::HashSet;

    #[test]
    fn valid_id_rejects_traversal_and_oversized() {
        assert!(valid_id("1950f4a12ab"));
        assert!(!valid_id(""));
        assert!(!valid_id("../secret"));
        assert!(!valid_id("a/b"));
        assert!(!valid_id("a\\b"));
        assert!(!valid_id("note-1"));
        assert!(!valid_id(&"a".repeat(65)));
    }

    #[test]
    fn new_id_is_unique_within_same_millisecond() {
        let ids: HashSet<String> = (0..100).map(|_| new_id()).collect();
        assert_eq!(ids.len(), 100);
        assert!(ids.iter().all(|id| valid_id(id)));
    }
}
