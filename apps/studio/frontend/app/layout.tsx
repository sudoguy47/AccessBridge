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
            <Link className="brand" href="/">
              <span className="brand-mark" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M3 18L7.5 6h2L14 18h-2.1l-.9-2.6H6L5.1 18H3zm3.6-4.4h3.8L8.5 8.1l-1.9 5.5zM15.5 6h4c2 0 3.2 1 3.2 2.8 0 1.2-.6 2.1-1.7 2.5 1.3.4 2.1 1.4 2.1 2.9 0 2-1.4 3.8-3.7 3.8h-3.9V6zm2.1 4.7h1.6c1 0 1.5-.5 1.5-1.3s-.5-1.3-1.5-1.3h-1.6v2.6zm0 5.2h1.8c1.1 0 1.7-.6 1.7-1.5 0-1-.6-1.5-1.7-1.5h-1.8v3z" fill="currentColor"/>
                </svg>
              </span>{" "}
              AccessBridge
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
