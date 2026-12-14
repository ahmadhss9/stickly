<script lang="ts">
  import { onMount, tick } from "svelte";
  import { listen } from "@tauri-apps/api/event";
  import {
    LogicalSize,
    PhysicalPosition,
    PhysicalSize,
    currentMonitor,
    cursorPosition,
    getCurrentWindow,
  } from "@tauri-apps/api/window";
  import { COLORS, DEFAULT_COLOR, resolveColor, tone, type ColorName } from "$lib/theme/colors";
  import { DEFAULT_THEME, THEMES, resolveTheme, type ThemeName, type ThemeSpec } from "$lib/theme/registry";
  import { DEFAULT_STICKER, resolveSticker, type StickerName } from "$lib/theme/stickers";
  import { morph } from "$lib/utils/morph";
  import CozySticker from "$lib/components/ui/CozySticker.svelte";
  import SmartBar from "$lib/components/note/SmartBar.svelte";
  import TitleBar from "$lib/components/note/TitleBar.svelte";
  import {
    clearCompletedChecklist,
    continueChecklistOnEnter,
    expandEmptyBracketOnSpace,
    findChecklistAtCursor,
    insertMathResult,
    parseChecklist,
    parseMathLines,
    toggleChecklistLine,
    toggleOrPrependChecklistAt,
    type MathMatch,
  } from "$lib/editor/scratchpad";
  import * as api from "$lib/api/tauri";

  const id = getCurrentWindow().label.replace(/^note-/, "");
  const ref = id.slice(-4).toUpperCase();

  let text = $state("");
  const checklist = $derived(parseChecklist(text));
  const mathMatches = $derived(parseMathLines(text));
  let color = $state<ColorName>(DEFAULT_COLOR);
  let theme = $state<ThemeName>(DEFAULT_THEME);
  let sticker = $state<StickerName>(DEFAULT_STICKER);
  let fontSize = $state(15);
  let animations = $state(true);
  let alwaysOnTopSetting = $state(false);
  let loaded = $state(false);
  let confirming = $state(false);
  let phase = $state<"entering" | "idle" | "closing">("entering");
  let rolledUp = $state(false);
  let expandedSize = $state<[number, number] | null>(null);
  let dockSide = $state<"left" | "right" | null>(null);
  let peeking = $state(false);
  let dockSlide = $state<"left" | "right" | null>(null);
  let dockHint = $state<"left" | "right" | null>(null);

  let rolling = false;
  let closing = false;
  let userDragging = false;
  let dockBusy = false;
  let lastHintCheck = 0;
  let lastPeekAt = 0;
  let dragStartedAt = 0;
  let dragStartPos: { x: number; y: number } | null = null;
  let suppressTabClick = false;
  let outsideSince: number | null = null;
  let undockedBounds: [number, number, number, number] | null = null;
  let dockWorkArea: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    scale: number;
  } | null = null;

  let stageEl: HTMLDivElement | undefined = $state();
  let barEl: HTMLDivElement | undefined = $state();
  let noteEl: HTMLDivElement | undefined = $state();
  let textareaEl: HTMLTextAreaElement | undefined = $state();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let confirmTimer: ReturnType<typeof setTimeout> | undefined;
  let dragWatchTimer: ReturnType<typeof setInterval> | undefined;
  let peekWatchTimer: ReturnType<typeof setInterval> | undefined;

  const palette = $derived(COLORS[color]);
  const themeSpec = $derived<ThemeSpec>(THEMES[theme]);
  const isTransparent = $derived(themeSpec.transparent);
  const tabLabel = $derived(
    text
      .split(/\r?\n/)
      .find((line) => line.trim())
      ?.trim()
      .slice(0, 40) || "Stiq note",
  );

  const prefersReducedMotion =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  type ResizeDir =
    | "North"
    | "South"
    | "East"
    | "West"
    | "NorthEast"
    | "NorthWest"
    | "SouthEast"
    | "SouthWest";

  function stopDragWatcher() {
    clearInterval(dragWatchTimer);
    dragWatchTimer = undefined;
  }

  function stopPeekWatcher() {
    clearInterval(peekWatchTimer);
    peekWatchTimer = undefined;
    outsideSince = null;
  }

  function startResize(dir: ResizeDir) {
    userDragging = false;
    stopDragWatcher();
    getCurrentWindow().startResizeDragging(dir);
  }

  function detectEdge(
    monitor: NonNullable<Awaited<ReturnType<typeof currentMonitor>>>,
    pos: { x: number; y: number },
    size: { width: number; height: number },
    cursor: { x: number; y: number },
  ): "left" | "right" | null {
    const left = monitor.workArea.position.x;
    const right = left + monitor.workArea.size.width;
    const scale = monitor.scaleFactor;
    const edgeSnap = Math.round(32 * scale);
    const cursorSnap = Math.round(14 * scale);

    if (pos.x <= left + edgeSnap || cursor.x <= left + cursorSnap) {
      return "left";
    }
    if (pos.x + size.width >= right - edgeSnap || cursor.x >= right - cursorSnap) {
      return "right";
    }
    return null;
  }

  function beginDrag() {
    userDragging = true;
    dockHint = null;
    dragStartedAt = performance.now();
    dragStartPos = null;
    getCurrentWindow()
      .outerPosition()
      .then((p) => {
        if (userDragging) dragStartPos = p;
      })
      .catch(() => {});
    stopDragWatcher();
    let pollBusy = false;
    dragWatchTimer = setInterval(async () => {
      if (pollBusy) return;
      pollBusy = true;
      try {
        if (!userDragging || closing || rolling) {
          userDragging = false;
          dragStartPos = null;
          stopDragWatcher();
          return;
        }
        const down = await api.isLeftMouseDown().catch(() => false);
        if (down) {
          updateDockHint();
        } else if (performance.now() - dragStartedAt >= 70) {
          stopDragWatcher();
          handleDragEnd();
        }
      } finally {
        pollBusy = false;
      }
    }, 50);
  }

  async function updateDockHint() {
    const now = performance.now();
    if (now - lastHintCheck < 45) return;
    lastHintCheck = now;
    if (!userDragging || dockSide || rolledUp || dockBusy || closing) {
      dockHint = null;
      return;
    }
    const win = getCurrentWindow();
    const [monitor, pos, size, cursor] = await Promise.all([
      currentMonitor(),
      win.outerPosition(),
      win.innerSize(),
      cursorPosition(),
    ]);
    if (!monitor || !userDragging || dockSide) {
      dockHint = null;
      return;
    }
    dockHint = detectEdge(monitor, pos, size, cursor);
  }

  function onTabPointerDown(e: PointerEvent) {
    if (e.button !== 0 || dockBusy || closing) return;
    const startX = e.screenX;
    const startY = e.screenY;
    let dragging = false;

    function onMove(ev: PointerEvent) {
      if (dragging) return;
      if (Math.hypot(ev.screenX - startX, ev.screenY - startY) >= 5) {
        dragging = true;
        cleanup();
        suppressTabClick = true;
        beginDrag();
        getCurrentWindow().startDragging();
      }
    }

    function cleanup() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
  }

  async function handleDragEnd() {
    const startSnap = dragStartPos;
    dragStartPos = null;
    userDragging = false;
    suppressTabClick = false;
    stopDragWatcher();
    dockHint = null;
    if (dockBusy || closing || rolling) return;
    const win = getCurrentWindow();
    const [monitor, pos, size, cursor] = await Promise.all([
      currentMonitor(),
      win.outerPosition(),
      win.innerSize(),
      cursorPosition(),
    ]);
    if (!monitor) return;
    const scale = monitor.scaleFactor;
    const left = monitor.workArea.position.x;
    const top = monitor.workArea.position.y;
    const right = left + monitor.workArea.size.width;
    const bottom = top + monitor.workArea.size.height;
    const detachPx = Math.round(32 * scale);
    const movedEnough =
      !startSnap ||
      Math.hypot(pos.x - startSnap.x, pos.y - startSnap.y) >= Math.round(8 * scale);

    if (!dockSide) {
      if (rolledUp || !movedEnough) return;
      const side = detectEdge(monitor, pos, size, cursor);
      if (side) {
        await dockToEdge(side, pos, size, { left, right, top, bottom, scale });
      }
    } else if (peeking) {
      const movedAway =
        dockSide === "left" ? pos.x > left + detachPx : pos.x + size.width < right - detachPx;
      if (movedAway) {
        await undock(false);
      } else if (undockedBounds && movedEnough) {
        undockedBounds[1] = pos.y;
        dockWorkArea = { left, right, top, bottom, scale };
        api.setDockState(id, undockedBounds).catch(() => {});
        save();
      }
    } else {
      const nearSide = detectEdge(monitor, pos, size, cursor);
      const area = { left, right, top, bottom, scale };
      if (nearSide) {
        dockBusy = true;
        try {
          dockSide = nearSide;
          dockWorkArea = area;
          const { tabW, tabH, minW, minH } = tuckedDimensions(scale);
          const tabX = nearSide === "left" ? left : right - tabW;
          const tabY = Math.max(top + 8, Math.min(pos.y, bottom - tabH - 8));
          if (undockedBounds) {
            undockedBounds[1] = tabY;
            api.setDockState(id, undockedBounds).catch(() => {});
          }
          await win.setAlwaysOnTop(true).catch(() => {});
          await win.setMinSize(new LogicalSize(minW, minH)).catch(() => {});
          await win.setSize(new PhysicalSize(tabW, tabH));
          await win.setPosition(new PhysicalPosition(tabX, tabY));
          save();
        } finally {
          dockBusy = false;
        }
      } else {
        await undock(true, { x: pos.x, y: pos.y, area });
      }
    }
  }

  function tuckedDimensions(scale: number) {
    if (sticker !== "none") {
      return {
        tabW: Math.round(62 * scale),
        tabH: Math.round(60 * scale),
        minW: 34,
        minH: 52,
      };
    }
    return {
      tabW: Math.round(34 * scale),
      tabH: Math.round(96 * scale),
      minW: 34,
      minH: 84,
    };
  }

  async function dockToEdge(
    side: "left" | "right",
    pos: { x: number; y: number },
    size: { width: number; height: number },
    area: { left: number; right: number; top: number; bottom: number; scale: number },
  ) {
    dockBusy = true;
    try {
      dockWorkArea = area;
      undockedBounds = [pos.x, pos.y, size.width, size.height];
      api.setDockState(id, undockedBounds).catch(() => {});
      dockSide = side;
      peeking = false;
      dockSlide = null;
      dockHint = null;

      const { tabW, tabH, minW, minH } = tuckedDimensions(area.scale);
      const tabX = side === "left" ? area.left : area.right - tabW;
      const tabY = Math.max(area.top + 8, Math.min(pos.y, area.bottom - tabH - 8));

      const win = getCurrentWindow();
      await win.setAlwaysOnTop(true);
      await win.setMinSize(new LogicalSize(minW, minH));
      await win.setSize(new PhysicalSize(tabW, tabH));
      await win.setPosition(new PhysicalPosition(tabX, tabY));
      save();
    } finally {
      dockBusy = false;
    }
  }

  async function peekOpen() {
    if (!dockSide || peeking || dockBusy || !undockedBounds || !dockWorkArea) return;
    stopPeekWatcher();
    dockBusy = true;
    try {
      const mon = await currentMonitor().catch(() => null);
      if (mon) {
        const left = mon.workArea.position.x;
        const top = mon.workArea.position.y;
        dockWorkArea = {
          left,
          right: left + mon.workArea.size.width,
          top,
          bottom: top + mon.workArea.size.height,
          scale: mon.scaleFactor,
        };
      }
      const [, savedY, peekW, peekH] = undockedBounds;
      const peekX = dockSide === "left" ? dockWorkArea.left : dockWorkArea.right - peekW;
      const peekY = Math.max(dockWorkArea.top, Math.min(savedY, dockWorkArea.bottom - peekH));

      if (animations && !prefersReducedMotion) {
        dockSlide = dockSide;
      }
      const win = getCurrentWindow();
      await win.setMinSize(new LogicalSize(272, 160)).catch(() => {});
      await win.setPosition(new PhysicalPosition(peekX, peekY));
      await win.setSize(new PhysicalSize(peekW, peekH));
      peeking = true;
      lastPeekAt = performance.now();
      await tick();
      await new Promise((r) => requestAnimationFrame(r));
      dockSlide = null;
      startPeekWatcher();
    } finally {
      dockBusy = false;
    }
  }

  async function isCursorInsideWindow(): Promise<boolean> {
    try {
      const win = getCurrentWindow();
      const [cursor, pos, size] = await Promise.all([
        cursorPosition(),
        win.outerPosition(),
        win.innerSize(),
      ]);
      const pad = 10;
      return (
        cursor.x >= pos.x - pad &&
        cursor.x <= pos.x + size.width + pad &&
        cursor.y >= pos.y - pad &&
        cursor.y <= pos.y + size.height + pad
      );
    } catch {
      return false;
    }
  }

  function canTuck(ignoreBusy = false): boolean {
    if (!dockSide || !peeking || (!ignoreBusy && dockBusy) || userDragging || closing || confirming) {
      return false;
    }
    if (document.activeElement === textareaEl) return false;
    if (document.querySelector(".picker-scroll")) return false;
    return true;
  }

  function startPeekWatcher() {
    if (peekWatchTimer || !dockSide || !peeking) return;
    outsideSince = null;
    let pollBusy = false;
    peekWatchTimer = setInterval(async () => {
      if (pollBusy) return;
      pollBusy = true;
      try {
        if (!dockSide || !peeking) {
          stopPeekWatcher();
          return;
        }
        if (await getCurrentWindow().isMinimized().catch(() => false)) {
          stopPeekWatcher();
          return;
        }
        if (!canTuck() || (await isCursorInsideWindow())) {
          outsideSince = null;
          return;
        }
        const now = performance.now();
        if (now - lastPeekAt < 500) return;
        outsideSince ??= now;
        if (now - outsideSince >= 280) {
          stopPeekWatcher();
          tuckBack();
        }
      } finally {
        pollBusy = false;
      }
    }, 150);
  }

  async function tuckBack() {
    if (!canTuck() || !dockSide || !undockedBounds || !dockWorkArea) return;
    const win = getCurrentWindow();
    if (await win.isMinimized().catch(() => false)) return;
    if (await isCursorInsideWindow()) return;
    stopPeekWatcher();
    dockBusy = true;
    try {
      const curSize = await win.innerSize().catch(() => null);
      if (
        curSize &&
        curSize.width >= Math.round(272 * dockWorkArea.scale) &&
        curSize.height >= Math.round(160 * dockWorkArea.scale) &&
        (curSize.width !== undockedBounds[2] || curSize.height !== undockedBounds[3])
      ) {
        undockedBounds = [undockedBounds[0], undockedBounds[1], curSize.width, curSize.height];
        api.setDockState(id, undockedBounds).catch(() => {});
        save();
      }
      if (animations && !prefersReducedMotion) {
        dockSlide = dockSide;
        await new Promise((r) => setTimeout(r, 140));
        if (!canTuck(true) || (await isCursorInsideWindow())) {
          dockSlide = null;
          return;
        }
      }
      const { tabW, tabH, minW, minH } = tuckedDimensions(dockWorkArea.scale);
      const tabX = dockSide === "left" ? dockWorkArea.left : dockWorkArea.right - tabW;
      const tabY = Math.max(
        dockWorkArea.top + 8,
        Math.min(undockedBounds[1], dockWorkArea.bottom - tabH - 8),
      );
      peeking = false;
      dockSlide = null;
      await win.setMinSize(new LogicalSize(minW, minH)).catch(() => {});
      await win.setSize(new PhysicalSize(tabW, tabH));
      await win.setPosition(new PhysicalPosition(tabX, tabY));
    } finally {
      dockBusy = false;
      if (dockSide && peeking && !closing) {
        startPeekWatcher();
      }
    }
  }

  async function undock(
    nudgeInward: boolean,
    drop?: {
      x: number;
      y: number;
      area: { left: number; right: number; top: number; bottom: number; scale: number };
    },
  ) {
    stopDragWatcher();
    stopPeekWatcher();
    dockBusy = true;
    try {
      const win = getCurrentWindow();
      await win.setMinSize(new LogicalSize(272, 160)).catch(() => {});
      if (drop && undockedBounds) {
        const [, , pw, ph] = undockedBounds;
        const nx = Math.max(drop.area.left + 16, Math.min(drop.x, drop.area.right - pw - 16));
        const ny = Math.max(drop.area.top + 16, Math.min(drop.y, drop.area.bottom - ph - 16));
        await win.setSize(new PhysicalSize(pw, ph));
        await win.setPosition(new PhysicalPosition(nx, ny));
      } else if (nudgeInward && dockSide && undockedBounds && dockWorkArea) {
        const [, py, pw, ph] = undockedBounds;
        const nudge = Math.round(48 * dockWorkArea.scale);
        const nx =
          dockSide === "left" ? dockWorkArea.left + nudge : dockWorkArea.right - pw - nudge;
        const ny = Math.max(dockWorkArea.top, Math.min(py, dockWorkArea.bottom - ph));
        await win.setSize(new PhysicalSize(pw, ph));
        await win.setPosition(new PhysicalPosition(nx, ny));
      }
      await win.setAlwaysOnTop(alwaysOnTopSetting).catch(() => {});
      dockSide = null;
      peeking = false;
      dockSlide = null;
      dockHint = null;
      undockedBounds = null;
      dockWorkArea = null;
      api.setDockState(id, null).catch(() => {});
      save();
    } finally {
      dockBusy = false;
    }
  }

  onMount(() => {
    let unlistenSettings: (() => void) | undefined;
    let unlistenMoved: (() => void) | undefined;
    let unlistenClose: (() => void) | undefined;

    (async () => {
      try {
        const [note, s] = await Promise.all([api.loadNote(id), api.getSettings()]);
        text = note.text;
        color = resolveColor(note.color);
        theme = resolveTheme(note.theme);
        sticker = resolveSticker(note.sticker);
        fontSize = s.font_size;
        animations = s.animations;
        alwaysOnTopSetting = s.always_on_top;

        const savedSide =
          note.dock_side === "left" || note.dock_side === "right" ? note.dock_side : null;
        const savedBounds =
          Array.isArray(note.undocked_bounds) && note.undocked_bounds.length === 4
            ? (note.undocked_bounds as [number, number, number, number])
            : null;
        const win = getCurrentWindow();
        const monitor = await currentMonitor().catch(() => null);

        if (savedSide && savedBounds && monitor) {
          const scale = monitor.scaleFactor;
          const left = monitor.workArea.position.x;
          const top = monitor.workArea.position.y;
          const right = left + monitor.workArea.size.width;
          const bottom = top + monitor.workArea.size.height;
          const minPhysW = Math.round(272 * scale);
          const minPhysH = Math.round(160 * scale);
          const safeW = savedBounds[2] < minPhysW ? Math.round(300 * scale) : savedBounds[2];
          const safeH = savedBounds[3] < minPhysH ? Math.round(300 * scale) : savedBounds[3];
          dockWorkArea = { left, right, top, bottom, scale };
          undockedBounds = [savedBounds[0], savedBounds[1], safeW, safeH];
          dockSide = savedSide;
          peeking = false;
          dockSlide = null;
          dockHint = null;
          await api.setDockState(id, undockedBounds).catch(() => {});

          const { tabW, tabH, minW, minH } = tuckedDimensions(scale);
          const tabX = savedSide === "left" ? left : right - tabW;
          const tabY = Math.max(top + 8, Math.min(savedBounds[1], bottom - tabH - 8));
          await win.setAlwaysOnTop(true).catch(() => {});
          await win.setMinSize(new LogicalSize(minW, minH)).catch(() => {});
          await win.setSize(new PhysicalSize(tabW, tabH)).catch(() => {});
          await win.setPosition(new PhysicalPosition(tabX, tabY)).catch(() => {});
        } else {
          dockSide = null;
          peeking = false;
          rolledUp = false;
          const [scale, pos, phys] = await Promise.all([
            win.scaleFactor(),
            win.outerPosition(),
            win.innerSize(),
          ]);
          const logW = Math.round(phys.width / scale);
          const logH = Math.round(phys.height / scale);
          if (logW < 272 || logH < 160) {
            const safeW = logW < 272 ? 300 : logW;
            const safeH = logH < 160 ? 300 : logH;
            await win.setMinSize(new LogicalSize(272, 160)).catch(() => {});
            await win.setAlwaysOnTop(s.always_on_top).catch(() => {});
            await win.setSize(new LogicalSize(safeW, safeH)).catch(() => {});
            if (monitor) {
              const physW = Math.round(safeW * monitor.scaleFactor);
              const physH = Math.round(safeH * monitor.scaleFactor);
              const left = monitor.workArea.position.x;
              const top = monitor.workArea.position.y;
              const right = left + monitor.workArea.size.width;
              const bottom = top + monitor.workArea.size.height;
              const cx = Math.max(left + 16, Math.min(pos.x, right - physW - 16));
              const cy = Math.max(top + 16, Math.min(pos.y, bottom - physH - 16));
              await win.setPosition(new PhysicalPosition(cx, cy)).catch(() => {});
            }
            await api.setDockState(id, null).catch(() => {});
            await api.setRollupState(id, null).catch(() => {});
            if (savedSide) {
              undockedBounds = null;
              await api
                .saveNote(id, {
                  text,
                  color,
                  theme,
                  sticker,
                  dock_side: null,
                  undocked_bounds: null,
                })
                .catch(() => {});
            }
          }
        }

        loaded = true;
        await tick();

        if (animations && !prefersReducedMotion) {
          await api.revealNote();
          await new Promise((r) => requestAnimationFrame(r));
          phase = "idle";
        } else {
          phase = "idle";
          await tick();
          await api.revealNote();
        }

        if (text.length === 0) textareaEl?.focus();

        unlistenSettings = await listen<api.Settings>("settings-changed", (event) => {
          fontSize = event.payload.font_size;
          animations = event.payload.animations;
          alwaysOnTopSetting = event.payload.always_on_top;
          if (dockSide) {
            getCurrentWindow().setAlwaysOnTop(true).catch(() => {});
          }
        });

        unlistenMoved = await getCurrentWindow().onMoved(() => {
          if (!userDragging || dockBusy || closing || rolling) return;
          updateDockHint();
        });

        unlistenClose = await getCurrentWindow().onCloseRequested(async () => {
          if (timer) {
            await save().catch(() => {});
          }
        });
      } catch {
        phase = "idle";
        await getCurrentWindow().show().catch(() => {});
      }
    })();

    return () => {
      unlistenSettings?.();
      unlistenMoved?.();
      unlistenClose?.();
      stopDragWatcher();
      stopPeekWatcher();
    };
  });

  function onInput() {
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  }

  async function save() {
    clearTimeout(timer);
    await api.saveNote(id, {
      text,
      color,
      theme,
      sticker,
      dock_side: dockSide,
      undocked_bounds: undockedBounds,
    });
  }

  function pickColor(name: ColorName) {
    const apply = () => (color = resolveColor(name));
    if (animations) morph(apply);
    else apply();
    save();
  }

  function pickSticker(name: StickerName) {
    const apply = () => (sticker = resolveSticker(name));
    if (animations) morph(apply);
    else apply();
    save();
  }

  function pickTheme(name: ThemeName) {
    const next = resolveTheme(name);
    const apply = () => (theme = next);
    if (animations) morph(apply);
    else apply();
    save();
  }

  async function newNote() {
    await api.newNote();
  }

  async function minimize() {
    await getCurrentWindow().minimize();
  }

  function animateWindowHeight(
    win: ReturnType<typeof getCurrentWindow>,
    width: number,
    fromH: number,
    toH: number,
    durationMs: number,
  ): Promise<void> {
    return new Promise((resolve) => {
      const start = performance.now();
      let inFlight = false;
      let lastApplied = -1;

      function step(now: number) {
        const t = Math.min(1, (now - start) / durationMs);
        const eased = 1 - (1 - t) ** 3;
        const h = Math.round(fromH + (toH - fromH) * eased);
        if (t >= 1) {
          win.setSize(new LogicalSize(width, toH)).catch(() => {}).finally(resolve);
          return;
        }
        if (!inFlight && h !== lastApplied) {
          inFlight = true;
          lastApplied = h;
          win
            .setSize(new LogicalSize(width, h))
            .catch(() => {})
            .finally(() => {
              inFlight = false;
            });
        }
        requestAnimationFrame(step);
      }

      requestAnimationFrame(step);
    });
  }

  async function toggleRollUp() {
    if (dockSide || rolling || closing || !stageEl || !noteEl || !barEl) return;
    rolling = true;
    try {
      const stageStyle = getComputedStyle(stageEl);
      const noteStyle = getComputedStyle(noteEl);
      const padY = parseFloat(stageStyle.paddingTop) + parseFloat(stageStyle.paddingBottom);
      const borderY =
        parseFloat(noteStyle.borderTopWidth) + parseFloat(noteStyle.borderBottomWidth);
      const barH = barEl.getBoundingClientRect().height;
      const collapsedH = Math.max(28, Math.ceil(barH + padY + borderY));

      const win = getCurrentWindow();
      const [scale, phys] = await Promise.all([win.scaleFactor(), win.innerSize()]);
      const w = Math.round(phys.width / scale);
      const h = Math.round(phys.height / scale);
      const shouldAnimate = animations && !prefersReducedMotion;

      if (!rolledUp) {
        textareaEl?.blur();
        expandedSize = [w, Math.max(160, h)];
        api.setRollupState(id, expandedSize).catch(() => {});
        await win.setMinSize(new LogicalSize(272, collapsedH));
        rolledUp = true;
        if (shouldAnimate) {
          await animateWindowHeight(win, w, h, collapsedH, 180);
        } else {
          await win.setSize(new LogicalSize(w, collapsedH));
        }
      } else {
        const targetH = Math.max(160, expandedSize?.[1] ?? 300);
        rolledUp = false;
        if (shouldAnimate) {
          await animateWindowHeight(win, w, h, targetH, 180);
        } else {
          await win.setSize(new LogicalSize(w, targetH));
        }
        await win.setMinSize(new LogicalSize(272, 160));
        expandedSize = null;
        api.setRollupState(id, null).catch(() => {});
      }
    } finally {
      rolling = false;
    }
  }

  async function applyTextUpdate(nextText: string, nextCursor?: number) {
    text = nextText;
    await tick();
    if (nextCursor !== undefined && textareaEl && !rolledUp) {
      textareaEl.focus();
      textareaEl.setSelectionRange(nextCursor, nextCursor);
    }
    save();
  }

  function onTextareaClick() {
    if (!textareaEl || !loaded) return;
    if (textareaEl.selectionStart !== textareaEl.selectionEnd) return;
    const item = findChecklistAtCursor(text, textareaEl.selectionStart);
    if (!item) return;
    applyTextUpdate(toggleChecklistLine(text, item.lineIndex), textareaEl.selectionStart);
  }

  function onTextareaKeyDown(e: KeyboardEvent) {
    if (!textareaEl || !loaded) return;
    const start = textareaEl.selectionStart;
    const end = textareaEl.selectionEnd;

    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      const res = toggleOrPrependChecklistAt(text, start);
      applyTextUpdate(res.text, res.cursor);
      return;
    }

    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const lineMatch = mathMatches.find((m) => start >= m.lineStart && start <= m.lineEnd);
      if (lineMatch) {
        e.preventDefault();
        applyMath(lineMatch);
      }
      return;
    }

    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const res = continueChecklistOnEnter(text, start, end);
      if (res) {
        e.preventDefault();
        applyTextUpdate(res.text, res.cursor);
      }
      return;
    }

    if (e.key === " " && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const res = expandEmptyBracketOnSpace(text, start, end);
      if (res) {
        e.preventDefault();
        applyTextUpdate(res.text, res.cursor);
      }
    }
  }

  function toggleChecklistItem(lineIndex: number) {
    applyTextUpdate(toggleChecklistLine(text, lineIndex));
  }

  function toggleChecklistAtCaret() {
    if (!loaded) return;
    const caret = textareaEl?.selectionStart ?? text.length;
    const res = toggleOrPrependChecklistAt(text, caret);
    applyTextUpdate(res.text, res.cursor);
  }

  function clearDoneChecklist() {
    applyTextUpdate(clearCompletedChecklist(text));
  }

  function applyMath(match: MathMatch) {
    const res = insertMathResult(text, match);
    applyTextUpdate(res.text, res.cursor);
  }

  async function insertEmoji(emoji: string) {
    if (!loaded) return;
    const start = textareaEl?.selectionStart ?? text.length;
    const end = textareaEl?.selectionEnd ?? text.length;
    text = text.slice(0, start) + emoji + text.slice(end);
    await tick();
    if (textareaEl && !rolledUp) {
      const caret = start + emoji.length;
      textareaEl.focus();
      textareaEl.setSelectionRange(caret, caret);
    }
    save();
  }

  async function closeWithAnimation(restoreBounds: boolean) {
    if (closing) return;
    closing = true;
    stopDragWatcher();
    stopPeekWatcher();
    if (animations && !prefersReducedMotion) {
      phase = "closing";
      await new Promise((r) => setTimeout(r, 150));
    }
    const win = getCurrentWindow();
    if (restoreBounds && dockSide && undockedBounds) {
      await win.setMinSize(new LogicalSize(272, 160)).catch(() => {});
      await win.setSize(new PhysicalSize(undockedBounds[2], undockedBounds[3])).catch(() => {});
      await win.setPosition(new PhysicalPosition(undockedBounds[0], undockedBounds[1])).catch(() => {});
      await win.setAlwaysOnTop(alwaysOnTopSetting).catch(() => {});
      await api.setDockState(id, null).catch(() => {});
      dockSide = null;
      undockedBounds = null;
      await api
        .saveNote(id, {
          text,
          color,
          theme,
          sticker,
          dock_side: null,
          undocked_bounds: null,
        })
        .catch(() => {});
    } else if (restoreBounds && rolledUp && expandedSize) {
      await win.setMinSize(new LogicalSize(272, 160)).catch(() => {});
      await win.setSize(new LogicalSize(expandedSize[0], expandedSize[1])).catch(() => {});
      await api.setRollupState(id, null).catch(() => {});
    }
    await win.destroy().catch(() => win.close());
  }

  async function closeNote() {
    await save();
    await closeWithAnimation(true);
  }

  async function deleteNote() {
    if (!confirming) {
      confirming = true;
      confirmTimer = setTimeout(() => (confirming = false), 3000);
      return;
    }
    clearTimeout(confirmTimer);
    if (timer) {
      await save().catch(() => {});
    }
    await api.deleteNote(id);
    await api.setRollupState(id, null).catch(() => {});
    await api.setDockState(id, null).catch(() => {});
    await closeWithAnimation(false);
  }
</script>

<svelte:window onblur={startPeekWatcher} />

<div
  bind:this={stageEl}
  class="stage"
  role="presentation"
  data-transparent={isTransparent}
  data-phase={phase}
  data-animations={animations}
  data-rolled-up={rolledUp}
  data-dock-tucked={dockSide !== null && !peeking}
  data-dock-slide={dockSlide ?? undefined}
  data-dock-hint={dockHint ?? undefined}
  style:--c-body={palette.body}
  style:--c-bar={palette.bar}
  style:--c-ink={palette.ink}
  onpointerenter={() => {
    if (dockSide && peeking) outsideSince = null;
  }}
>
  {#if dockSide && !peeking}
    <button
      type="button"
      class="dock-tab"
      data-side={dockSide}
      data-sticker-tab={sticker !== "none"}
      title={tabLabel}
      aria-label="Open docked note: {tabLabel}"
      onpointerdown={onTabPointerDown}
      onclick={() => {
        if (suppressTabClick) {
          suppressTabClick = false;
          return;
        }
        peekOpen();
      }}
      oncontextmenu={(e) => {
        e.preventDefault();
        undock(true);
      }}
    >
      {#if sticker !== "none"}
        <CozySticker
          name={sticker}
          mode="peek"
          side={dockSide}
          outlineColor="var(--c-body)"
          class="size-[46px]"
        />
      {:else}
        <span
          class="absolute top-1.5 bottom-1.5 w-1 rounded-full {dockSide === 'right'
            ? 'right-1'
            : 'left-1'}"
          style:background="var(--c-bar)"
        ></span>
        <span class="flex flex-col gap-1 opacity-55">
          <span class="size-1 rounded-full bg-current"></span>
          <span class="size-1 rounded-full bg-current"></span>
          <span class="size-1 rounded-full bg-current"></span>
        </span>
      {/if}
    </button>
  {:else}
    {#if isTransparent}
      {#if !rolledUp}
        <div
          class="absolute top-0 right-2 left-2 z-20 h-1.5 cursor-ns-resize"
          role="presentation"
          onmousedown={() => startResize("North")}
        ></div>
        <div
          class="absolute right-2 bottom-0 left-2 z-20 h-1.5 cursor-ns-resize"
          role="presentation"
          onmousedown={() => startResize("South")}
        ></div>
        <div
          class="absolute top-0 left-0 z-20 size-2.5 cursor-nwse-resize"
          role="presentation"
          onmousedown={() => startResize("NorthWest")}
        ></div>
        <div
          class="absolute top-0 right-0 z-20 size-2.5 cursor-nesw-resize"
          role="presentation"
          onmousedown={() => startResize("NorthEast")}
        ></div>
        <div
          class="absolute bottom-0 left-0 z-20 size-2.5 cursor-nesw-resize"
          role="presentation"
          onmousedown={() => startResize("SouthWest")}
        ></div>
        <div
          class="absolute right-0 bottom-0 z-20 size-2.5 cursor-nwse-resize"
          role="presentation"
          onmousedown={() => startResize("SouthEast")}
        ></div>
      {/if}
      <div
        class="absolute top-2 right-0 bottom-2 z-20 w-1.5 cursor-ew-resize"
        role="presentation"
        onmousedown={() => startResize("East")}
      ></div>
      <div
        class="absolute top-2 bottom-2 left-0 z-20 w-1.5 cursor-ew-resize"
        role="presentation"
        onmousedown={() => startResize("West")}
      ></div>
    {/if}
    <div
      bind:this={noteEl}
      class="note"
      role="region"
      aria-label="Sticky note"
      data-theme={theme}
      data-tone={tone(color)}
      data-ref={ref}
      data-animations={animations}
      data-rolled-up={rolledUp}
      style:--font-size={`${fontSize}px`}
    >
      <TitleBar
        bind:barEl
        {color}
        {theme}
        {sticker}
        {animations}
        {confirming}
        {rolledUp}
        docked={dockSide !== null}
        onpickColor={pickColor}
        onpickTheme={pickTheme}
        onpickEmoji={insertEmoji}
        onpickSticker={pickSticker}
        onchecklist={toggleChecklistAtCaret}
        onnew={newNote}
        ondelete={deleteNote}
        onminimize={minimize}
        onclose={closeNote}
        onrollup={toggleRollUp}
        onundock={() => undock(true)}
        ondragstart={beginDrag}
      />
      <textarea
        bind:this={textareaEl}
        class="body"
        bind:value={text}
        oninput={onInput}
        onclick={onTextareaClick}
        onkeydown={onTextareaKeyDown}
        onblur={startPeekWatcher}
        disabled={!loaded}
        readonly={rolledUp}
        tabindex={rolledUp ? -1 : 0}
        placeholder="Write a note… ([] for tasks, 2 + 2 = for math)"
        spellcheck="false"
      ></textarea>
      {#if theme === "stickers" && !rolledUp}
        <CozySticker
          name={sticker === "none" ? "stiq" : sticker}
          mode="badge"
          class="pointer-events-none absolute right-2 z-10 size-11 -rotate-6 drop-shadow-md {checklist.length >
            0 || mathMatches.length > 0
            ? 'bottom-7'
            : 'bottom-2'}"
        />
      {/if}
      {#if !rolledUp}
        <SmartBar
          {checklist}
          {mathMatches}
          {animations}
          ontoggleItem={toggleChecklistItem}
          onclearDone={clearDoneChecklist}
          oninsertMath={applyMath}
        />
      {/if}
    </div>
  {/if}
</div>
