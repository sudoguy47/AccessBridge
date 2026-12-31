import type { Prefs } from "../shared/types";

const STYLE_ID = "accessbridge-visual-style";

export function applyVisual(prefs: Prefs): void {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.documentElement.appendChild(style);
  }
  const filters: string[] = [];
  if (prefs.highContrast) filters.push("contrast(1.35) saturate(1.1)");
  if (prefs.grayscale) filters.push("grayscale(1)");
  if (prefs.invert) filters.push("invert(1) hue-rotate(180deg)");
  const rules: string[] = [
    `html { font-size: ${16 * (prefs.textScale / 100)}px !important; }`,
    `body { line-height: ${prefs.lineHeight} !important; letter-spacing: ${prefs.letterSpacing}px !important; }`,
    `p, li, td, th, span, div, a, button, label, input, select, textarea { letter-spacing: ${prefs.letterSpacing}px !important; }`,
  ];
  if (filters.length) rules.push(`html { filter: ${filters.join(" ")} !important; }`);
  if (prefs.highlightLinks) rules.push(`a { outline: 2px solid #1a73e8 !important; outline-offset: 1px !important; }`);
  if (prefs.highlightInteractive) {
    rules.push(`button, [role="button"], input, select, textarea, [tabindex] { outline: 2px dashed #e8710a !important; outline-offset: 1px !important; }`);
  }
  if (prefs.focusVisible) {
    rules.push(`:focus-visible { outline: 3px solid #ffd60a !important; outline-offset: 2px !important; }`);
  }
  style.textContent = rules.join("\n");
}

export function clearVisual(): void {
  document.getElementById(STYLE_ID)?.remove();
}
