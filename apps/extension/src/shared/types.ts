export type LangPref = "en" | "bn" | "auto";

export interface Prefs {
  textScale: number;        // 80–160 (%)
  lineHeight: number;       // 1.2–2.2
  letterSpacing: number;    // 0–4 (px)
  highContrast: boolean;
  grayscale: boolean;
  invert: boolean;
  highlightLinks: boolean;
  highlightInteractive: boolean;
  focusVisible: boolean;
  keyboardAssist: boolean;
  inspector: boolean;
  speechRate: number;       // 0.6–1.8
  speechPitch: number;      // 0.5–1.5
  speechLang: LangPref;
  voiceURI: string;         // "" = system default
  readingMode: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  textScale: 100,
  lineHeight: 1.6,
  letterSpacing: 0,
  highContrast: false,
  grayscale: false,
  invert: false,
  highlightLinks: false,
  highlightInteractive: false,
  focusVisible: true,
  keyboardAssist: false,
  inspector: false,
  speechRate: 1,
  speechPitch: 1,
  speechLang: "auto",
  voiceURI: "",
  readingMode: false,
};

export const PREFS_KEY = "accessbridge_prefs";

export type ContentRequest =
  | { type: "apply-prefs"; prefs: Prefs }
  | { type: "reset-prefs" }
  | { type: "speech"; action: "read-selection" | "read-page" | "pause" | "resume" | "stop" | "next" | "prev" }
  | { type: "get-voices" }
  | { type: "speech-state" }
  | { type: "open-reading-mode" }
  | { type: "toggle-inspector"; on: boolean }
  | { type: "ping" };

export interface VoiceInfo { name: string; lang: string; voiceURI: string; isDefault: boolean }
export interface SpeechState { speaking: boolean; paused: boolean; index: number; total: number; message?: string }

// STUDIO_URL lives in the popup (Vite-processed); content/background must not touch import.meta.
