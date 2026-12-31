import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AccessBridge — Make the Web Accessible to Everyone",
  description:
    "AccessBridge Studio scans public websites for accessibility barriers and explains how to fix them. AccessBridge Assist helps people browse more independently. SDG 10.2.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to main content</a>
        <header className="site">
          <div className="wrap nav">
            <Link className="brand" href="/" aria-label="AccessBridge home">
              <span className="brand-mark" aria-hidden="true">AB</span> AccessBridge
            </Link>
            <nav aria-label="Primary">
              <ul>
                <li><Link href="/#scanner">Scanner</Link></li>
                <li><Link href="/install">Get the extension</Link></li>
                <li><Link href="/docs">Documentation</Link></li>
                <li><Link href="/privacy">Privacy</Link></li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="site">
          <div className="wrap">
            <nav aria-label="Footer">
              <ul>
                <li><Link href="/docs">Documentation</Link></li>
                <li><Link href="/privacy">Privacy</Link></li>
                <li><Link href="/install">Install extension</Link></li>
              </ul>
            </nav>
            <p>
              AccessBridge — Make the Web Accessible to Everyone. Built for SEU CS Spark 2026 under
              SDG 10 (Reduced Inequalities), Target 10.2: empower and promote the inclusion of all,
              irrespective of disability. Automated scans do not certify WCAG compliance.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
