import type { Action } from "svelte/action";
import { hideTabTip, showTabTip } from "$lib/api/tauri";

const SHOW_DELAY_MS = 320;
// Label padding, border, and room for the shadow. Keep in step with .tab-tip in app.css.
const CHROME_WIDTH = 18 + 20;

type TabTipOptions = { side: "left" | "right"; text: string };

let ruler: CanvasRenderingContext2D | null = null;

function textWidth(text: string): number {
  ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return text.length * 7;
  ruler.font = '500 11px "Segoe UI", system-ui, sans-serif';
  return ruler.measureText(text).width;
}

/** Stiq's own tooltip for an edge sticker, drawn in a separate window beside it. */
export const tabTip: Action<HTMLElement, TabTipOptions> = (node, initial) => {
  let options = initial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shown = false;

  function show() {
    shown = true;
    const width = Math.ceil(textWidth(options.text)) + CHROME_WIDTH + 1;
    showTabTip(options.side, options.text, width).catch(() => {});
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(show, SHOW_DELAY_MS);
  }

  function hide() {
    clearTimeout(timer);
    if (!shown) return;
    shown = false;
    hideTabTip().catch(() => {});
  }

  node.addEventListener("pointerenter", schedule);
  node.addEventListener("pointerleave", hide);
  node.addEventListener("pointerdown", hide);
  window.addEventListener("blur", hide);

  return {
    update(next) {
      options = next;
    },
    destroy() {
      hide();
      node.removeEventListener("pointerenter", schedule);
      node.removeEventListener("pointerleave", hide);
      node.removeEventListener("pointerdown", hide);
      window.removeEventListener("blur", hide);
    },
  };
};
