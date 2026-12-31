type PrefsLike = { keyboardAssist: boolean };

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusables(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

function step(dir: 1 | -1): void {
  const items = focusables();
  if (!items.length) return;
  const i = items.indexOf(document.activeElement as HTMLElement);
  const next = i === -1 ? (dir === 1 ? items[0] : items[items.length - 1])
    : items[(i + dir + items.length) % items.length];
  next.focus();
  next.scrollIntoView({ block: "nearest" });
}

function nextHeading(): void {
  const heads = Array.from(document.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6"));
  const cur = document.activeElement;
  const after = heads.find((h) => {
    const r = h.getBoundingClientRect();
    return r.bottom > 0 && !(cur && h.contains(cur));
  }) || heads[0];
  if (after) {
    after.setAttribute("tabindex", "-1");
    after.focus({ preventScroll: false });
  }
}

/**
 * Active only when the popup toggle enables it. Uses Alt+Arrow / Alt+H so
 * normal browser shortcuts and typing are never hijacked.
 */
export function installKeyboardAssist(getPrefs: () => PrefsLike, onEscape: () => void): void {
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { onEscape(); return; }
    if (!getPrefs().keyboardAssist) return;
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    else if (e.key.toLowerCase() === "h") { e.preventDefault(); nextHeading(); }
  }, true);
}
