import Link from "next/link";

export const metadata = { title: "Install AccessBridge Assist — AccessBridge" };

export default function InstallPage() {
  return (
    <div className="wrap prose">
      <h1>AccessBridge Assist — Chrome extension</h1>
      <p>
        A privacy-first assistant for blind, low-vision, keyboard-only, and reading-difficulty users:
        read-aloud (English, and Bangla when your system has a Bangla voice), text/contrast controls,
        simplified reading mode, keyboard focus help, and an element inspector.
      </p>
      <div className="alert alert-note" role="note">
        <strong>Honest scope:</strong> AccessBridge Assist enhances pages temporarily in Chrome on desktop.
        It does not repair a website&apos;s source code, does not replace screen readers such as NVDA, JAWS,
        VoiceOver or TalkBack, and is not claimed to work in Android browsers.
      </div>
      <h2>Install (developer build used for this hackathon)</h2>
      <ol>
        <li>Build the extension: <code>cd apps/extension && npm install && npm run build</code> (creates <code>dist/</code>).</li>
        <li>Open <code>chrome://extensions</code> in Chrome.</li>
        <li>Turn on <strong>Developer mode</strong>.</li>
        <li>Choose <strong>Load unpacked</strong> and select the <code>apps/extension/dist</code> folder.</li>
        <li>Pin AccessBridge Assist and open it from the toolbar on any web page.</li>
      </ol>
      <h2>Permissions, plainly</h2>
      <ul>
        <li><code>storage</code> — saves your display/speech preferences on this device only.</li>
        <li><code>activeTab</code> + <code>scripting</code> — applies your chosen adjustments to the current tab when you use the popup.</li>
        <li>Nothing is uploaded. No browsing history, passwords, or form values are collected.</li>
      </ul>
      <p>Prefer fixing barriers at the source? <Link href="/#scanner">Scan your website with AccessBridge Studio</Link>.</p>
    </div>
  );
}
