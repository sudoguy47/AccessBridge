import type { Prefs } from "../shared/types";

const PANEL_ID = "accessbridge-reading-panel";

function primaryBlocks(): HTMLElement[] {
  const main = document.querySelector("main, article, [role='main']") ?? document.body;
  const blocks = Array.from(
    main.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6,p,li,blockquote"),
  ).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && (el.textContent || "").trim().length >= 2;
  });
  return blocks.length ? blocks : Array.from(document.querySelectorAll<HTMLElement>("p")).filter((el) => el.textContent?.trim());
}

export function openReadingMode(prefs: Prefs, onReadAloud: (blocks: string[]) => void): void {
  closeReadingMode();
  const blocks = primaryBlocks();
  const panel = document.createElement("section");
  panel.id = PANEL_ID;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-label", "AccessBridge simplified reading view");
  panel.style.cssText = [
    "position:fixed", "inset:0", "z-index:2147483646", "overflow:auto",
    "background:#0b0f16", "color:#f2f5fa", "padding:24px 18px 48px",
    "font-family:system-ui,-apple-system,'Segoe UI',sans-serif",
    "line-height:1.7",
  ].join(";");

  const inner = document.createElement("div");
  inner.style.cssText = `max-width:44rem;margin:0 auto;font-size:${20 * (prefs.textScale / 100)}px;line-height:${Math.max(prefs.lineHeight, 1.6)};letter-spacing:${prefs.letterSpacing}px`;
  const h = document.createElement("h1");
  h.textContent = "Reading view";
  h.style.fontSize = "1.4em";
  inner.appendChild(h);

  const bar = document.createElement("div");
  bar.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 20px";
  const readBtn = document.createElement("button");
  readBtn.type = "button"; readBtn.textContent = "Read aloud";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button"; closeBtn.textContent = "Exit reading view (Esc)";
  for (const b of [readBtn, closeBtn]) {
    b.style.cssText = "padding:8px 14px;border-radius:8px;border:1px solid #3a4658;background:#16202e;color:#f2f5fa;cursor:pointer;font-size:16px";
  }
  readBtn.addEventListener("click", () =>
    onReadAloud(blocks.map((b) => (b.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean)));
  closeBtn.addEventListener("click", closeReadingMode);
  bar.append(readBtn, closeBtn);
  inner.appendChild(bar);

  for (const b of blocks) {
    const clone = document.createElement(b.tagName === "LI" ? "p" : b.tagName.toLowerCase());
    clone.textContent = (b.textContent || "").replace(/\s+/g, " ").trim();
    if (/^H[1-6]$/.test(b.tagName)) clone.setAttribute("style", "margin:1.2em 0 .4em");
    else clone.setAttribute("style", "margin:.7em 0");
    inner.appendChild(clone);
  }
  if (!blocks.length) {
    const p = document.createElement("p");
    p.textContent = "AccessBridge could not find readable headings or paragraphs on this page.";
    inner.appendChild(p);
  }
  panel.appendChild(inner);
  document.documentElement.appendChild(panel);
  closeBtn.focus();
}

export function closeReadingMode(): void {
  document.getElementById(PANEL_ID)?.remove();
}
export function readingModeOpen(): boolean { return !!document.getElementById(PANEL_ID); }
