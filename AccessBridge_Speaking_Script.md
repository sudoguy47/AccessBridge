# AccessBridge — Live Presentation Speaking Script

**Target Duration:** ~4–5 minutes (adaptable to 3 minutes by trimming transition lines)  
**Narrative Arc:** Problem → Human Impact → Solution → Studio Demo → Assist Demo → How It Works → SDG 10.2 Impact → Closing  
**Delivery Tip:** Speak conversationally to the judges rather than reading the slide headings aloud. Let the visuals and real product screenshots anchor each point.

---

## Slide 1 — Introduction (`0:00–0:25`)
**Visual cue:** Title slide — *Making the Web Accessible for Everyone.*

> "Hello everyone. Today we are presenting **AccessBridge** — an accessibility ecosystem built around a simple mission: making the web more accessible for everyone.  
>
> Our project aligns with **UN Sustainable Development Goal 10 — Reduced Inequalities**, specifically **Target 10.2**, which calls for empowering and promoting the inclusion of all people, irrespective of disability.  
>
> Instead of approaching web accessibility from only one angle, AccessBridge connects two complementary tools: **AccessBridge Studio** for developers, and **AccessBridge Assist** for everyday web users."

---

## Slide 2 — The Problem (`0:25–1:00`)
**Visual cue:** Annotated broken webpage mockup showing 5 real barriers.

> "Here is the core problem: the web is not equally accessible to everyone.  
>
> Look at the mockup on the left. Visually, a page like this might pass a quick glance from a sighted developer using a mouse. But underneath the surface, five common barriers are quietly breaking the experience:  
> 1. An informative image with no `alt` attribute — so a screen reader announces only 'image'.  
> 2. Muted text on a muted background with low contrast that fades away for low-vision readers.  
> 3. A form input relying only on placeholder text, next to an icon-only button with no accessible name.  
> 4. Skipped heading levels — jumping straight from `h1` to `h4` — which distorts the page outline.  
> 5. And tight layouts or Bangla text declared as `lang="en"`, which causes speech engines to mispronounce the page.  
>
> Developers rarely intend to ship these barriers — they simply remain invisible during ordinary visual testing."

---

## Slide 3 — The Human Impact (`1:00–1:35`)
**Visual cue:** Four affected user pathways + gap banner.

> "Those technical defects have a very real human cost.  
>
> For a blind person using a screen reader, an unnamed button or unlabeled input on a civic or university portal isn't a minor UI quirk — it can stop them from completing a form independently.  
>
> For someone with low vision or reading difficulties, poor contrast and cramped spacing make reading exhausting. For a keyboard-only user, missing focus indicators or positive `tabindex` values break navigation without a mouse. And for multilingual and Bangla readers, missing `lang` declarations or legacy non-Unicode fonts prevent speech tools from reading text accurately.  
>
> That leaves us with a clear gap: developers need clear, human-centered feedback to fix websites at the source — and users need practical help while navigating the web today."

---

## Slide 4 — Introducing AccessBridge (`1:35–2:05`)
**Visual cue:** Two-column ecosystem split (Studio + Assist).

> "That is why we built **AccessBridge** as one ecosystem with two connected products.  
>
> On the left is **AccessBridge Studio**, our developer web platform. Developers submit a public URL — or test our clearly labelled fixtures — and Studio identifies detectable accessibility barriers, explains their human impact, maps them to WCAG 2.2 criteria, and provides practical before-and-after remediation examples.  
>
> On the right is **AccessBridge Assist**, our privacy-first Chrome extension. It gives end users immediate, reversible reading, speech, visual, and keyboard comfort controls right inside their browser.  
>
> One distinction we want to state clearly: **Assist supports more comfortable browsing, but it does not automatically repair source websites, and it is not a replacement for native screen readers like NVDA, JAWS, VoiceOver, or TalkBack.**"

---

## Slide 5 — AccessBridge Studio (`2:05–2:45`)
**Visual cue:** Genuine Studio screenshots (Live URL scan, Scanner input, Finding card with code fix).

> "These are genuine screenshots from **AccessBridge Studio**.  
>
> In **panel 1**, you can see a live URL scan running with Playwright and `axe-core`, grouping findings from Critical to Minor and stating honestly what automated scanning can and cannot prove — we never claim WCAG certification or fake percentage scores.  
>
> In **panel 2**, developers can scan public HTTP or HTTPS websites behind SSRF and DNS protections, or explore our labelled broken, accessible, and multilingual Bangla fixtures.  
>
> And in **panel 3**, look at what a developer receives for each finding: the severity level, the WCAG 2.2 reference, a plain-language *'Why it matters'* explanation, the exact affected DOM selector, the detected HTML snippet, and an illustrative before-and-after code fix they can copy and adapt. Once they update their site, they can click **Rescan** to compare resolved, remaining, and newly introduced issues."

---

## Slide 6 — AccessBridge Assist (`2:45–3:25`)
**Visual cue:** Genuine Assist popup screenshots + live Simplified Reading View (EN + Bangla).

> "Now let's look at the end-user side with genuine screenshots of **AccessBridge Assist**, our Manifest V3 Chrome extension.  
>
> On the left, the **Read aloud** section uses the browser's built-in Web Speech API to read selected text or the full page with pause, resume, stop, paragraph navigation, speed, pitch, and English or Bangla language options — and it clearly notifies the user if no Bangla voice is installed on their operating system.  
>
> In the middle, **Visual comfort** controls let users scale text, adjust line and letter spacing, enable high contrast, grayscale, color inversion, link and interactive highlights, strong focus outlines, an opt-in keyboard assistant, and an element inspector — all reversible with a single **Reset all settings** button.  
>
> On the right is our **Simplified Reading View** displaying bilingual Bangla and English content cleanly with a high-visibility focus ring. Crucially, Assist requests only `storage`, `activeTab`, and `scripting` permissions, stores preferences strictly in `chrome.storage.local`, and makes **zero network calls**."

---

## Slide 7 — How AccessBridge Works (`3:25–3:55`)
**Visual cue:** Dual-track Studio + Assist workflow diagram.

> "Under the hood, the architecture is clean, deterministic, and intentionally separated.  
>
> In **Studio's developer workflow**, a submitted URL first passes SSRF and DNS public-IP validation so internal or metadata addresses are blocked. Playwright renders the live JavaScript page in headless Chromium, runs `axe-core` alongside our nine deterministic custom rules — including Bangla script and font checks — normalizes findings with human-impact guidance, and stores derived reports in SQLite for rescan comparison. No generative AI is required for detection.  
>
> In **Assist's user workflow**, nothing leaves the browser. When the user opens the popup on a webpage, Assist injects its modular content script locally on demand to provide speech, visual, reading, and keyboard assistance — completely private and fully reversible."

---

## Slide 8 — Impact and SDG Alignment (`3:55–4:25`)
**Visual cue:** SDG 10 / Target 10.2 anchor panel + 4 contribution pillars.

> "Bringing this back to **SDG 10, Target 10.2**: AccessBridge does not pretend to solve every challenge of disability with a single tool, and we do not invent unmeasured impact numbers.  
>
> Instead, we focus on four tangible contributions to digital inclusion:  
> 1. Raising developer awareness by connecting technical WCAG rules to real human impact.  
> 2. Making fixes actionable with selectors, before-and-after code examples, and real rescan verification.  
> 3. Offering immediate, private browsing comfort to users on websites that have not yet been fixed.  
> 4. Supporting both English and Bangla web content so local communities are included from day one."

---

## Slide 9 — Closing (`4:25–4:45`)
**Visual cue:** Closing statement — *An Accessible Web Is Not a Privilege. It Should Be the Standard.*

> "To close: an accessible web is not a privilege — it should be the standard.  
>
> With **AccessBridge Studio** helping developers build better websites, and **AccessBridge Assist** helping people browse more comfortably today, we are taking a practical, honest step toward a more inclusive digital world.  
>
> Thank you — we would be glad to answer your questions or walk through a live demo."
