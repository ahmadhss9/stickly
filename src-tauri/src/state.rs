use serde::{Deserialize, Serialize};
use std::{
    collections::{HashMap, HashSet},
    sync::Mutex,
};
use tauri::menu::CheckMenuItem;
use tauri_plugin_global_shortcut::Shortcut;

use crate::shortcut::DEFAULT_SHORTCUT;

#[derive(Default)]
pub struct AppState {
    pub active_shortcut: Mutex<Option<Shortcut>>,
    pub autostart_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    pub focus_on_reveal: Mutex<HashSet<String>>,
    pub rolled_up: Mutex<HashMap<String, (f64, f64)>>,
    pub docked_bounds: Mutex<HashMap<String, (i32, i32, u32, u32)>>,
}

#[derive(Serialize, Deserialize)]
#[serde(default)]
pub struct Note {
    pub text: String,
    pub color: String,
    pub theme: String,
    pub sticker: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dock_side: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub undocked_bounds: Option<(i32, i32, u32, u32)>,
}

impl Default for Note {
    fn default() -> Self {
        Self {
            text: String::new(),
            color: "yellow".into(),
            theme: "classic".into(),
            sticker: "stiq".into(),
            dock_side: None,
            undocked_bounds: None,
        }
    }
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
pub struct Settings {
    pub default_color: String,
    pub default_theme: String,
    pub font_size: u16,
    pub always_on_top: bool,
    pub animations: bool,
    pub launch_at_login: bool,
    pub new_note_shortcut: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            default_color: "butter".into(),
            default_theme: "classic".into(),
            font_size: 15,
            always_on_top: false,
            animations: true,
            launch_at_login: false,
            new_note_shortcut: DEFAULT_SHORTCUT.into(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::Note;

    #[test]
    fn note_emoji_utf8_round_trip() {
        let original = Note {
            text: "✅ Buy ☕ & 🌿 — ✨🚀👩‍💻❤️".into(),
            color: "butter".into(),
            theme: "classic".into(),
            sticker: "cat".into(),
            dock_side: None,
            undocked_bounds: None,
        };
        let json = serde_json::to_string(&original).expect("serialize note with emojis");
        let restored: Note = serde_json::from_str(&json).expect("deserialize note with emojis");
        assert_eq!(restored.text, original.text);
        assert_eq!(restored.color, original.color);
        assert_eq!(restored.theme, original.theme);
        assert_eq!(restored.sticker, original.sticker);
    }

    #[test]
    fn note_dock_state_round_trip() {
        let legacy: Note = serde_json::from_str(r#"{"text":"hi","color":"butter","theme":"classic"}"#)
            .expect("legacy json deserializes");
        assert_eq!(legacy.sticker, "stiq");
        assert_eq!(legacy.dock_side, None);
        assert_eq!(legacy.undocked_bounds, None);

        let docked = Note {
            text: "docked".into(),
            color: "butter".into(),
            theme: "stickers".into(),
            sticker: "stiq".into(),
            dock_side: Some("left".into()),
            undocked_bounds: Some((100, 140, 300, 300)),
        };
        let json = serde_json::to_string(&docked).expect("serialize docked note");
        let restored: Note = serde_json::from_str(&json).expect("deserialize docked note");
        assert_eq!(restored.dock_side.as_deref(), Some("left"));
        assert_eq!(restored.undocked_bounds, Some((100, 140, 300, 300)));
    }
}
