const PANEL_ID = "accessbridge-inspector-panel";
let active = false;
let handler: ((e: MouseEvent) => void) | null = null;

function approxName(el: HTMLElement): string {
  const aria = el.getAttribute("aria-label")?.trim();
  if (aria) return aria;
  const labelledby = el.getAttribute("aria-labelledby");
  if (labelledby) {
    const t = labelledby.split(/\s+/).map((id) => document.getElementById(id)?.textContent?.trim()).filter(Boolean).join(" ");
    if (t) return t;
  }
  if (el.id) {
    const lab = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
    if (lab?.textContent?.trim()) return lab.textContent.trim();
  }
  const wrap = el.closest("label");
  if (wrap?.textContent?.trim()) return wrap.textContent.trim().slice(0, 120);
  if (el.tagName === "IMG") {
    const alt = el.getAttribute("alt")?.trim();
    if (alt) return alt;
  }
  return (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 160) || el.getAttribute("title") || "";
}

function describe(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute("role") || (tag === "button" ? "button" : tag === "a" ? "link" : tag === "img" ? "img" : "—");
  const name = approxName(el);
  const interactive = /^(button|a|input|select|textarea)$/.test(tag) || !!el.closest("a,button") || el.hasAttribute("tabindex");
  const hint = tag === "button" || (tag === "a" && el.hasAttribute("href")) ? "Activate with Enter (or Space for buttons)."
    : tag === "input" || tag === "textarea" ? "Type directly; Tab moves to the next field."
    : interactive ? "Focus it with Tab, then activate with Enter/Space."
    : "Not obviously interactive.";
  return [
    `Element: <${tag}>  Role: ${role}`,
    `Accessible name (approx.): ${name || "(none found)"}`,
    `Has an accessible label: ${name ? "yes (heuristic)" : "no"}`,
    `Appears interactive: ${interactive ? "yes" : "no"}`,
    `Keyboard hint: ${hint}`,
    "Note: this is an approximation, not the exact output of NVDA, JAWS, VoiceOver or TalkBack.",
  ].join("\n");
}

function showPanel(text: string, onClose?: () => void): void {
  closeInspectorPanel();
  const panel = document.createElement("section");
  panel.id = PANEL_ID;
  panel.setAttribute("role", "status");
  panel.setAttribute("aria-label", "Element inspection result");
  panel.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:360px;background:#0b0f16;color:#f2f5fa;border:1px solid #45536a;border-radius:10px;padding:14px 16px;font:14px/1.5 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)";
  const pre = document.createElement("pre");
  pre.style.cssText = "margin:0 0 10px;white-space:pre-wrap;font-family:inherit";
  pre.textContent = text;
  const btn = document.createElement("button");
  btn.type = "button"; btn.textContent = "Close (Esc)";
  btn.style.cssText = "padding:6px 12px;border-radius:8px;border:1px solid #45536a;background:#16202e;color:#f2f5fa;cursor:pointer";
  btn.addEventListener("click", () => {
    setInspector(false);
    onClose?.();
  });
  panel.append(pre, btn);
  document.documentElement.appendChild(panel);
  btn.focus();
}

export function closeInspectorPanel(): void { document.getElementById(PANEL_ID)?.remove(); }

export function setInspector(on: boolean, onDisable?: () => void): void {
  closeInspectorPanel();
  if (handler && active) document.removeEventListener("click", handler, true);
  handler = null; active = false;
  if (!on) return;
  active = true;
  showPanel("Inspector on: click any element on the page to inspect it. Press Esc to exit.", onDisable);
  handler = (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest(`#${PANEL_ID}`)) return;
    e.preventDefault(); e.stopPropagation();
    showPanel(describe(t), onDisable);
  };
  document.addEventListener("click", handler, true);
}
