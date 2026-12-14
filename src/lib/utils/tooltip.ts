import type { Action } from "svelte/action";

let tipEl: HTMLDivElement | null = null;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let activeOwner: HTMLElement | null = null;

function ensureTooltip(): HTMLDivElement {
  if (!tipEl) {
    tipEl = document.createElement("div");
    tipEl.className = "stiq-tooltip";
    tipEl.setAttribute("role", "tooltip");
    tipEl.dataset.visible = "false";
    document.body.appendChild(tipEl);
  }
  return tipEl;
}

function hideTooltip(owner?: HTMLElement) {
  clearTimeout(showTimer);
  showTimer = undefined;
  if (owner && activeOwner && owner !== activeOwner) return;
  activeOwner = null;
  if (tipEl) {
    tipEl.dataset.visible = "false";
  }
}

function positionTooltip(el: HTMLDivElement, anchor: HTMLElement) {
  const rect = anchor.getBoundingClientRect();
  if (!rect.width && !rect.height) return;

  el.style.left = "0px";
  el.style.top = "0px";
  const tipRect = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 5;

  let top = Math.round(rect.bottom + gap);
  if (top + tipRect.height + 6 > vh) {
    const above = Math.round(rect.top - tipRect.height - gap);
    top = above >= 4 ? above : Math.max(4, Math.round(vh - tipRect.height - 6));
  }

  const rawLeft = Math.round(rect.left + rect.width / 2 - tipRect.width / 2);
  const maxLeft = Math.max(6, Math.round(vw - tipRect.width - 6));
  const left = Math.max(6, Math.min(rawLeft, maxLeft));

  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

export const tooltip: Action<HTMLElement, string | null | undefined> = (node, initialText) => {
  let currentText = initialText ?? "";

  function show() {
    if (!currentText) return;
    if (node.getAttribute("aria-expanded") === "true") return;
    if (window.innerHeight < 72) return;
    if (!document.body.contains(node)) return;

    const el = ensureTooltip();
    el.textContent = currentText;
    activeOwner = node;
    positionTooltip(el, node);
    el.dataset.visible = "true";
  }

  function scheduleShow() {
    clearTimeout(showTimer);
    if (!currentText) return;
    if (node.getAttribute("aria-expanded") === "true") return;
    if (window.innerHeight < 72) return;
    showTimer = setTimeout(show, 320);
  }

  function onHide() {
    hideTooltip(node);
  }

  node.addEventListener("pointerenter", scheduleShow);
  node.addEventListener("focusin", scheduleShow);
  node.addEventListener("pointerleave", onHide);
  node.addEventListener("pointerdown", onHide);
  node.addEventListener("blur", onHide);
  node.addEventListener("keydown", onHide);
  window.addEventListener("scroll", onHide, true);

  return {
    update(nextText) {
      currentText = nextText ?? "";
      if (!currentText) {
        hideTooltip(node);
      } else if (activeOwner === node && tipEl && tipEl.dataset.visible === "true") {
        tipEl.textContent = currentText;
        positionTooltip(tipEl, node);
      }
    },
    destroy() {
      hideTooltip(node);
      node.removeEventListener("pointerenter", scheduleShow);
      node.removeEventListener("focusin", scheduleShow);
      node.removeEventListener("pointerleave", onHide);
      node.removeEventListener("pointerdown", onHide);
      node.removeEventListener("blur", onHide);
      node.removeEventListener("keydown", onHide);
      window.removeEventListener("scroll", onHide, true);
    },
  };
};
