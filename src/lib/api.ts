import { invoke } from "@tauri-apps/api/core";

export type Note = { text: string; color: string; theme: string };

export type Settings = {
  default_color: string;
  default_theme: string;
  font_size: number;
  always_on_top: boolean;
  animations: boolean;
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
export const deleteNote = (id: string) => invoke<void>("delete_note", { id });

