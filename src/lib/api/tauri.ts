import { invoke } from "@tauri-apps/api/core";

export type Note = {
  text: string;
  color: string;
  theme: string;
  sticker?: string;
  dock_side?: "left" | "right" | null;
  undocked_bounds?: [number, number, number, number] | null;
};

export type Settings = {
  default_color: string;
  default_theme: string;
  font_size: number;
  always_on_top: boolean;
  animations: boolean;
  launch_at_login: boolean;
  new_note_shortcut: string;
};

export function getSettings(): Promise<Settings> {
  return invoke("get_settings");
}

export function setSettings(settings: Settings): Promise<void> {
  return invoke("set_settings", { settings });
}

export const loadNote = (id: string) => invoke<Note>("load_note", { id });
export const saveNote = (id: string, note: Note) => invoke<void>("save_note", { id, note });
export const newNote = () => invoke<void>("new_note");
export const reopenNote = (id: string) => invoke<void>("reopen_note", { id });
export const revealNote = () => invoke<void>("reveal_note");
export const setRollupState = (id: string, expanded: [number, number] | null) =>
  invoke<void>("set_rollup_state", { id, expanded });
export const setDockState = (id: string, bounds: [number, number, number, number] | null) =>
  invoke<void>("set_dock_state", { id, bounds });
export const deleteNote = (id: string) => invoke<void>("delete_note", { id });
export const isLeftMouseDown = () => invoke<boolean>("is_left_mouse_down");

