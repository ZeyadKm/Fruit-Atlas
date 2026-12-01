/**
 * Keeps keyboard and screen-reader focus inside the topmost open layer (a sheet,
 * a confirm dialog, a celebration). Everything else directly under <body> is made
 * `inert` while a layer is open, so Tab can't wander into the page behind.
 */
const stack: HTMLElement[] = [];

function apply() {
  const top = stack[stack.length - 1];
  for (const node of Array.from(document.body.children)) {
    if (!(node instanceof HTMLElement)) continue;
    const shouldBeInert = !!top && !node.contains(top);
    if (shouldBeInert && !node.inert) {
      node.inert = true;
      node.dataset.layerInert = '1';
    } else if (!shouldBeInert && node.dataset.layerInert) {
      node.inert = false;
      delete node.dataset.layerInert;
    }
  }
}

/** Register an open layer; returns the cleanup that removes it again. */
export function pushLayer(el: HTMLElement): () => void {
  stack.push(el);
  apply();
  return () => {
    const i = stack.lastIndexOf(el);
    if (i >= 0) stack.splice(i, 1);
    apply();
  };
}

/** True when `el` is the topmost open layer (so only it reacts to Escape). */
export function isTopLayer(el: HTMLElement | null): boolean {
  return !!el && stack[stack.length - 1] === el;
}
