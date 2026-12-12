import { defineConfig } from "vite";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],

  // Keep Vite from clearing the terminal, so Rust compile errors stay visible.
  clearScreen: false,

  server: {
    port: 1420,
    strictPort: true,
    host: "127.0.0.1",
    // The Rust side is watched by Tauri itself, not by Vite.
    watch: { ignored: ["**/src-tauri/**"] },
  },
});