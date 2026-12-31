export const metadata = { title: "Privacy — AccessBridge" };

export default function PrivacyPage() {
  return (
    <div className="wrap prose">
      <h1>Privacy</h1>
      <h2>AccessBridge Assist (extension)</h2>
      <ul>
        <li>Preferences (text size, contrast, speech rate, language) are stored only in your browser via <code>chrome.storage.local</code>.</li>
        <li>No browsing history is collected. Page content is never transmitted to us or any server.</li>
        <li>Form values, passwords, and sensitive page content are never read for storage or transmission.</li>
        <li>Read-aloud uses your browser&apos;s built-in speech synthesis; text is not sent to a paid TTS service.</li>
        <li>No account is required.</li>
      </ul>
      <h2>AccessBridge Studio (this website)</h2>
      <ul>
        <li>When you submit a public URL, our server resolves it (with SSRF protections), fetches/renders it, and analyses it.</li>
        <li>Reports (findings, selectors, short element snippets) are stored in SQLite so history/rescan comparison works. Full page sources, cookies, credentials, and form values are not stored.</li>
        <li>Demo-fixture analyses process HTML you supply in the browser-to-backend request; only the derived findings are retained.</li>
        <li>No advertising trackers, analytics beacons, or third-party AI transmission are used in this MVP. AI assistance is disabled by default.</li>
        <li>Do not submit URLs that require login or contain personal data. Private/localhost addresses are blocked.</li>
      </ul>
      <h2>Data retention</h2>
      <p>
        Hackathon MVP: scan reports remain in the backend database until an operator deletes them
        (<code>scans.db</code>). Extension preferences remain on your device until you reset them in the popup or
        remove the extension. Contact the team via the channels listed in the repository README to request deletion.
      </p>
    </div>
  );
}
