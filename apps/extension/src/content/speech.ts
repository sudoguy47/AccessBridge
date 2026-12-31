import type { Prefs, SpeechState, VoiceInfo } from "../shared/types";

function visible(el: Element): boolean {
  const r = (el as HTMLElement).getBoundingClientRect();
  const s = getComputedStyle(el as HTMLElement);
  return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
}

export function extractBlocks(root: ParentNode = document): string[] {
  const nodes = Array.from(root.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,blockquote,td"));
  const out: string[] = [];
  for (const n of nodes) {
    if (!visible(n)) continue;
    const t = (n.textContent || "").replace(/\s+/g, " ").trim();
    if (t.length >= 2 && t !== out[out.length - 1]) out.push(t);
  }
  if (!out.length) {
    const raw = (root instanceof Document ? root.body?.innerText : (root as HTMLElement).innerText) || "";
    const t = raw.replace(/\s+/g, " ").trim();
    if (t) out.push(t.slice(0, 4000));
  }
  return out;
}

export function listVoices(): VoiceInfo[] {
  if (!("speechSynthesis" in window)) return [];
  return speechSynthesis.getVoices().map((v) => ({
    name: v.name, lang: v.lang, voiceURI: v.voiceURI, isDefault: v.default,
  }));
}

export class SpeechEngine {
  private blocks: string[] = [];
  private index = -1;
  private prefs: Prefs;
  private runId = 0;
  message = "";

  constructor(prefs: Prefs) { this.prefs = prefs; }
  setPrefs(p: Prefs) { this.prefs = p; }

  get state(): SpeechState {
    return {
      speaking: "speechSynthesis" in window && speechSynthesis.speaking,
      paused: "speechSynthesis" in window && speechSynthesis.paused,
      index: this.index, total: this.blocks.length,
      message: this.message || undefined,
    };
  }

  private pickVoice(text: string): SpeechSynthesisVoice | null {
    const voices = speechSynthesis.getVoices();
    if (!voices.length) return null;
    if (this.prefs.voiceURI) {
      const chosen = voices.find((v) => v.voiceURI === this.prefs.voiceURI);
      if (chosen) return chosen;
    }
    const bn = () => voices.find((v) => v.lang.toLowerCase().startsWith("bn"));
    const en = () => voices.find((v) => v.lang.toLowerCase().startsWith("en")) || voices[0];
    const wantBn = this.prefs.speechLang === "bn" || (this.prefs.speechLang === "auto" && /[\u0980-\u09FF]/.test(text));
    if (wantBn) {
      const v = bn();
      if (!v) this.message = "No Bangla voice is available in this browser/OS, so Bangla text will be read with the default voice (pronunciation may be poor). Install a Bangla voice in your system settings for better results.";
      return v ?? en();
    }
    return en();
  }

  private speakCurrent(): void {
    if (this.index < 0 || this.index >= this.blocks.length) return;
    const currentRun = ++this.runId;
    const text = this.blocks[this.index];
    const u = new SpeechSynthesisUtterance(text);
    u.rate = this.prefs.speechRate;
    u.pitch = this.prefs.speechPitch;
    const v = this.pickVoice(text);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.onend = () => {
      if (currentRun !== this.runId) return;
      if (this.index >= 0 && this.index < this.blocks.length - 1) {
        this.index++;
        this.speakCurrent();
      }
    };
    u.onerror = (ev) => {
      if (currentRun !== this.runId) return;
      if (ev.error === "canceled" || ev.error === "interrupted") return;
      this.message = "Speech was interrupted by the browser.";
    };
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  start(blocks: string[], at = 0): SpeechState {
    if (!("speechSynthesis" in window)) {
      this.message = "This browser does not support speech synthesis.";
      return this.state;
    }
    this.message = "";
    this.blocks = blocks;
    this.index = Math.min(at, Math.max(blocks.length - 1, 0));
    if (!blocks.length) { this.message = "No readable text found on this page."; return this.state; }
    this.speakCurrent();
    return this.state;
  }

  readSelection(): SpeechState {
    const sel = window.getSelection()?.toString().trim() ?? "";
    if (!sel) { this.message = "Select some text first, then choose “Read selected text”."; return this.state; }
    return this.start([sel]);
  }

  readPage(): SpeechState { return this.start(extractBlocks(document)); }
  readBlocks(blocks: string[]): SpeechState { return this.start(blocks); }

  pause(): SpeechState { speechSynthesis?.pause(); return this.state; }
  resume(): SpeechState { speechSynthesis?.resume(); return this.state; }
  stop(): SpeechState {
    this.runId++;
    speechSynthesis?.cancel();
    this.index = -1;
    return this.state;
  }
  next(): SpeechState {
    if (this.index < this.blocks.length - 1) { this.index++; this.speakCurrent(); }
    return this.state;
  }
  prev(): SpeechState {
    if (this.index > 0) { this.index--; this.speakCurrent(); }
    return this.state;
  }
}
