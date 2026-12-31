import {
  DEFAULT_PREFS, PREFS_KEY, type ContentRequest, type Prefs,
} from "../shared/types";
import { applyVisual, clearVisual } from "./visual";
import { SpeechEngine, listVoices } from "./speech";
import { closeReadingMode, openReadingMode, readingModeOpen } from "./reading";
import { installKeyboardAssist } from "./keyboard";
import { closeInspectorPanel, setInspector } from "./inspector";

declare global { interface Window { __accessBridgeLoaded?: boolean } }
if (window.__accessBridgeLoaded) throw new Error("already loaded");
window.__accessBridgeLoaded = true;

let prefs: Prefs = { ...DEFAULT_PREFS };
const speech = new SpeechEngine(prefs);

function disableInspector() {
  if (prefs.inspector) {
    prefs = { ...prefs, inspector: false };
    void chrome.storage.local.set({ [PREFS_KEY]: prefs });
  }
}

function refresh() {
  speech.setPrefs(prefs);
  applyVisual(prefs);
  setInspector(prefs.inspector, disableInspector);
}

installKeyboardAssist(() => prefs, () => {
  closeReadingMode();
  closeInspectorPanel();
  if (prefs.inspector) {
    setInspector(false);
    disableInspector();
  }
});

chrome.storage.local.get(PREFS_KEY).then((r) => {
  if (r[PREFS_KEY]) prefs = { ...DEFAULT_PREFS, ...(r[PREFS_KEY] as Prefs) };
  refresh();
}).catch(() => refresh());

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[PREFS_KEY]?.newValue) {
    prefs = { ...DEFAULT_PREFS, ...(changes[PREFS_KEY].newValue as Prefs) };
    refresh();
  }
});

chrome.runtime.onMessage.addListener((msg: ContentRequest, _sender, sendResponse) => {
  try {
    switch (msg.type) {
      case "ping": sendResponse({ ok: true }); break;
      case "apply-prefs":
        prefs = { ...msg.prefs }; refresh(); sendResponse({ ok: true }); break;
      case "reset-prefs":
        prefs = { ...DEFAULT_PREFS }; clearVisual(); closeReadingMode(); setInspector(false);
        speech.stop(); sendResponse({ ok: true }); break;
      case "speech": {
        if (msg.action === "read-selection") sendResponse(speech.readSelection());
        else if (msg.action === "read-page") sendResponse(speech.readPage());
        else if (msg.action === "pause") sendResponse(speech.pause());
        else if (msg.action === "resume") sendResponse(speech.resume());
        else if (msg.action === "stop") sendResponse(speech.stop());
        else if (msg.action === "next") sendResponse(speech.next());
        else if (msg.action === "prev") sendResponse(speech.prev());
        break;
      }
      case "get-voices": sendResponse(listVoices()); break;
      case "speech-state": sendResponse(speech.state); break;
      case "open-reading-mode": {
        const wasOpen = readingModeOpen();
        if (wasOpen) closeReadingMode();
        else openReadingMode(prefs, (blocks) => speech.readBlocks(blocks));
        sendResponse({ ok: true, open: !wasOpen });
        break;
      }
      case "toggle-inspector":
        prefs = { ...prefs, inspector: msg.on }; setInspector(msg.on, disableInspector); sendResponse({ ok: true }); break;
      default: sendResponse({ ok: false });
    }
  } catch (err) {
    sendResponse({ ok: false, error: String(err) });
  }
  return false;
});

// Voice lists often populate asynchronously.
if ("speechSynthesis" in window) speechSynthesis.getVoices();
