use tauri_plugin_global_shortcut::{Code, Modifiers, Shortcut};

pub const DEFAULT_SHORTCUT: &str = "Ctrl+Alt+N";

pub fn default_shortcut() -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyN)
}

fn has_primary_modifier(mods: Modifiers) -> bool {
    mods.intersects(Modifiers::CONTROL | Modifiers::ALT | Modifiers::SUPER)
}

fn is_reserved_ctrl_combo(parsed: &Shortcut) -> bool {
    parsed.mods == Modifiers::CONTROL
        && matches!(
            parsed.key,
            Code::KeyC | Code::KeyV | Code::KeyX | Code::KeyZ | Code::KeyA | Code::KeyS
        )
}

pub fn parse_shortcut(raw: &str) -> Result<Shortcut, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Shortcut cannot be empty".into());
    }
    let parsed = trimmed
        .parse::<Shortcut>()
        .map_err(|e| format!("Invalid shortcut '{trimmed}': {e}"))?;
    if !has_primary_modifier(parsed.mods) {
        return Err("Shortcut must include Ctrl, Alt, or Win (Shift alone is not allowed)".into());
    }
    if is_reserved_ctrl_combo(&parsed) {
        return Err("Standard editing shortcuts like Ctrl+C/Ctrl+V cannot be global hotkeys".into());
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
        assert!(parse_shortcut("Shift+A").is_err());
        assert!(parse_shortcut("Ctrl+V").is_err());
        assert!(parse_shortcut("Ctrl+C").is_err());
        assert!(parse_shortcut("Ctrl+Alt+N").is_ok());
        assert!(parse_shortcut("Ctrl+Shift+K").is_ok());
    }
}
