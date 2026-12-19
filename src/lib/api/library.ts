import { invoke } from "@tauri-apps/api/core";
import type { Note } from "./tauri";

export type NoteStatus = "active" | "archived" | "trashed";
export type LibraryNote = Note & {
  id: string;
  pinned: boolean;
  collection: string;
  status: NoteStatus;
  updated_at: number;
};
export type Change =
  | { kind: "pin"; pinned: boolean }
  | { kind: "move"; status: NoteStatus }
  | { kind: "label"; collection: string }
  | { kind: "purge" };

export const listNotes = () => invoke<LibraryNote[]>("list_notes");
export const openNote = (id: string) => invoke<void>("open_library_note", { id });
export const createNote = (color?: string, collection?: string) =>
  invoke<void>("create_library_note", { color, collection });
export const changeNote = (id: string, change: Change) =>
  invoke<void>("change_library_note", { id, change });
export const settings = () => invoke<void>("show_note_settings");


export const openAuthorProfile = () => invoke<void>("open_author_profile");
