import { DEFAULT_PREFS, PREFS_KEY } from "../shared/types";

// Seed default preferences on install/update. No network, no tracking.
chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(PREFS_KEY);
  if (!existing[PREFS_KEY]) await chrome.storage.local.set({ [PREFS_KEY]: DEFAULT_PREFS });
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "ping") { sendResponse({ ok: true }); return false; }
  return false;
});
