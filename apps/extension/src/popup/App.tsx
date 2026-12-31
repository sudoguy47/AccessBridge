import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_PREFS, PREFS_KEY,
  type ContentRequest, type Prefs, type SpeechState, type VoiceInfo,
} from "../shared/types";

const STUDIO_URL = import.meta.env.VITE_STUDIO_URL ?? "http://localhost:3000";

async function sendToTab(msg: ContentRequest): Promise<unknown> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error("No active tab found.");
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] })
    .catch(() => undefined); // already injected is fine
  return chrome.tabs.sendMessage(tab.id, msg);
}

export default function App() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [voices, setVoices] = useState<VoiceInfo[]>([]);
  const [status, setStatus] = useState("Ready. Open any web page, then use the controls.");
  const [speech, setSpeech] = useState<SpeechState | null>(null);

  useEffect(() => {
    chrome.storage.local.get(PREFS_KEY).then((r) => {
      if (r[PREFS_KEY]) setPrefs({ ...DEFAULT_PREFS, ...(r[PREFS_KEY] as Prefs) });
    }).catch(() => undefined);
  }, []);

  const apply = useCallback(async (next: Prefs, announce?: string) => {
    setPrefs(next);
    await chrome.storage.local.set({ [PREFS_KEY]: next }).catch(() => undefined);
    try {
      await sendToTab({ type: "apply-prefs", prefs: next });
      if (announce) setStatus(announce);
    } catch {
      setStatus("Preferences saved locally. Open this popup on a standard web page to apply them.");
    }
  }, []);

  const update = (patch: Partial<Prefs>) => void apply({ ...prefs, ...patch });

  async function act(msg: ContentRequest, label: string) {
    try {
      const res = (await sendToTab(msg)) as SpeechState | VoiceInfo[] | { ok?: boolean; open?: boolean; error?: string };
      if (Array.isArray(res)) { setVoices(res); setStatus(res.length ? `${res.length} voices available.` : "No voices reported by this browser yet."); }
      else if (res && typeof res === "object" && "speaking" in res) {
        setSpeech(res as SpeechState);
        setStatus((res as SpeechState).message || label);
      } else if (res && typeof res === "object" && "open" in res) {
        setStatus(res.open ? "Reading view opened. Press Esc to exit." : "Reading view closed.");
      } else if (res && typeof res === "object" && (res as { error?: string }).error) {
        setStatus(String((res as { error?: string }).error));
      } else setStatus(label);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Could not reach the page. Restricted browser pages (like chrome://) cannot be modified.");
    }
  }

  async function reset() {
    await chrome.storage.local.set({ [PREFS_KEY]: DEFAULT_PREFS }).catch(() => undefined);
    setPrefs(DEFAULT_PREFS);
    try { await sendToTab({ type: "reset-prefs" }); } catch { /* page may forbid injection */ }
    setSpeech(null);
    setStatus("All AccessBridge settings reset to defaults.");
  }

  const toggle = (key: keyof Prefs) => (
    <div className="row" key={key}>
      <label htmlFor={`pf-${key}`}>{TOGGLE_LABELS[key]}</label>
      <input id={`pf-${key}`} type="checkbox" checked={Boolean(prefs[key])}
             onChange={(e) => update({ [key]: e.target.checked } as Partial<Prefs>)} />
    </div>
  );

  const slider = (key: "textScale" | "lineHeight" | "letterSpacing" | "speechRate" | "speechPitch",
                    label: string, min: number, max: number, step: number, fmt: (v: number) => string) => (
    <div className="row" key={key}>
      <label htmlFor={`pf-${key}`}>{label}</label>
      <input id={`pf-${key}`} type="range" min={min} max={max} step={step} value={prefs[key]}
             onChange={(e) => update({ [key]: Number(e.target.value) } as Partial<Prefs>)} />
      <span className="val" aria-hidden="true">{fmt(prefs[key] as number)}</span>
    </div>
  );

  return (
    <>
      <header>
        <h1><span className="mark" aria-hidden="true">AB</span> AccessBridge Assist</h1>
        <p>Read aloud, comfort display, and keyboard help — on this device only.</p>
      </header>
      <main>
        <fieldset>
          <legend>Read aloud</legend>
          <div className="row">
            <label htmlFor="pf-voice">Voice</label>
            <select id="pf-voice" value={prefs.voiceURI}
                    onChange={(e) => update({ voiceURI: e.target.value })}>
              <option value="">System default</option>
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
            </select>
          </div>
          <div className="row">
            <label htmlFor="pf-lang">Language</label>
            <select id="pf-lang" value={prefs.speechLang}
                    onChange={(e) => update({ speechLang: e.target.value as Prefs["speechLang"] })}>
              <option value="auto">Auto (detect Bangla script)</option>
              <option value="en">English</option>
              <option value="bn">Bangla</option>
            </select>
          </div>
          {slider("speechRate", "Speed", 0.6, 1.8, 0.1, (v) => `${v.toFixed(1)}×`)}
          {slider("speechPitch", "Pitch", 0.5, 1.5, 0.1, (v) => v.toFixed(1))}
          <p className="hint">
            Screen-reader note: this uses your browser&apos;s speech synthesis. It is not a replacement for
            NVDA, JAWS, VoiceOver, or TalkBack. If no Bangla voice is installed, Bangla text may be pronounced poorly.
          </p>
          <div className="btns">
            <button type="button" className="primary" onClick={() => void act({ type: "speech", action: "read-selection" }, "Reading selected text…")}>Read selected text</button>
            <button type="button" onClick={() => void act({ type: "speech", action: "read-page" }, "Reading page…")}>Read page</button>
            <button type="button" onClick={() => void act({ type: "speech", action: "pause" }, "Paused.")}>Pause</button>
            <button type="button" onClick={() => void act({ type: "speech", action: "resume" }, "Resumed.")}>Resume</button>
            <button type="button" onClick={() => void act({ type: "speech", action: "prev" }, "Previous paragraph.")}>‹ Prev</button>
            <button type="button" onClick={() => void act({ type: "speech", action: "next" }, "Next paragraph.")}>Next ›</button>
            <button type="button" onClick={() => void act({ type: "speech", action: "stop" }, "Speech stopped.")}>Stop</button>
            <button type="button" onClick={() => void act({ type: "get-voices" }, "Voices loaded.")}>Load voices</button>
          </div>
          {speech && <p className="hint">Paragraph {speech.total ? speech.index + 1 : 0} of {speech.total}{speech.paused ? " · paused" : ""}</p>}
        </fieldset>

        <fieldset>
          <legend>Visual comfort (temporary, reversible)</legend>
          {slider("textScale", "Text size", 80, 160, 5, (v) => `${v}%`)}
          {slider("lineHeight", "Line spacing", 1.2, 2.2, 0.1, (v) => v.toFixed(1))}
          {slider("letterSpacing", "Letter spacing", 0, 4, 0.5, (v) => `${v}px`)}
          {toggle("highContrast")}
          {toggle("grayscale")}
          {toggle("invert")}
          {toggle("highlightLinks")}
          {toggle("highlightInteractive")}
          {toggle("focusVisible")}
        </fieldset>

        <fieldset>
          <legend>Reading &amp; keyboard</legend>
          <div className="btns">
            <button type="button" onClick={() => void act({ type: "open-reading-mode" }, "Reading view opened. Press Esc to exit.")}>Simplified reading mode</button>
          </div>
          {toggle("keyboardAssist")}
          <p className="hint">When on: Alt+→ / Alt+← move between controls, Alt+H jumps to the next heading, Esc closes panels. Normal shortcuts are never hijacked.</p>
          {toggle("inspector")}
          <p className="hint">Inspector: click any element to learn its type, approximate accessible name, and keyboard hints.</p>
        </fieldset>

        <p className="status" role="status" aria-live="polite">{status}</p>
      </main>
      <footer>
        <a className="studio" href={STUDIO_URL} target="_blank" rel="noreferrer">Open AccessBridge Studio ↗</a>
        <button type="button" className="danger" onClick={() => void reset()}>Reset all settings</button>
      </footer>
    </>
  );
}

const TOGGLE_LABELS: Record<string, string> = {
  highContrast: "High contrast",
  grayscale: "Grayscale",
  invert: "Invert colours",
  highlightLinks: "Highlight links",
  highlightInteractive: "Highlight interactive elements",
  focusVisible: "Strong focus outline",
  keyboardAssist: "Keyboard navigation assistant",
  inspector: "Element inspector (click page elements)",
};
