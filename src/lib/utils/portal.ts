// Escapes .note clipping/transforms while preserving stage CSS vars.
export function portal(node: HTMLElement, target?: HTMLElement | null) {
  const host = target ?? node.closest(".stage") ?? document.body;
  host.appendChild(node);
  return {
    destroy() {
      node.remove();
    },
  };
}
