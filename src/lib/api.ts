import { invoke } from "@tauri-apps/api/core";

export type Note = { text: string; color: string; theme: string };

export const loadNote = (id: string) => invoke<Note>("load_note", { id });
export const saveNote = (id: string, note: Note) => invoke<void>("save_note", { id, note });
export const newNote = () => invoke<void>("new_note");
export const deleteNote = (id: string) => invoke<void>("delete_note", { id });