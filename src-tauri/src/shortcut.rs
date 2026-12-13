use tauri_plugin_global_shortcut::{Code, Modifiers, Shortcut};

pub const DEFAULT_SHORTCUT: &str = "Ctrl+Alt+N";

pub fn default_shortcut() -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyN)
}

pub fn parse_shortcut(raw: &str) -> Result<Shortcut, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Shortcut cannot be empty".into());
    }
    let parsed = trimmed
        .parse::<Shortcut>()
        .map_err(|e| format!("Invalid shortcut '{trimmed}': {e}"))?;
    if parsed.mods.is_empty() {
        return Err("Shortcut must include Ctrl, Alt, or Shift".into());
    }
    Ok(parsed)
}

#[cfg(test)]
mod tests {
    use super::parse_shortcut;

    #[test]
    fn parse_shortcut_validates_empty_and_modifiers() {
        assert!(parse_shortcut("").is_err());
        assert!(parse_shortcut("   ").is_err());
        assert!(parse_shortcut("N").is_err());
        assert!(parse_shortcut("Ctrl+Alt+N").is_ok());
        assert!(parse_shortcut("Ctrl+Shift+K").is_ok());
    }
}
