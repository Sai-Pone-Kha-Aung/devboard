'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type ReactElement } from 'react';
import { Badge, ThemeToggle, WindowDots, WindowHeader } from '@/components/ui';
import { cn } from '@/lib/cn';

const RELEASE_VERSION = 'v0.2.0';
const GITHUB_REPO_URL = 'https://github.com/Sai-Pone-Kha-Aung/devboard';
const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases`;
const MACOS_DMG_URL = `${GITHUB_REPO_URL}/releases/download/${RELEASE_VERSION}/DevBoard_0.2.0_aarch64.dmg`;

interface ShowcaseTab {
  readonly id: 'annotations' | 'dark' | 'welcome';
  readonly label: string;
  readonly filename: string;
  readonly src: string;
  readonly alt: string;
}

const DEFAULT_SHOWCASE_TAB: ShowcaseTab = {
  id: 'welcome',
  label: 'Drag & Drop Workspace',
  filename: 'devboard://studio/welcome',
  src: '/screenshots/devboard-welcome.png',
  alt: 'DevBoard Welcome stage with drag-and-drop file upload and quick demo launchers',
};

const SHOWCASE_TABS: readonly ShowcaseTab[] = [
  DEFAULT_SHOWCASE_TAB,
  {
    id: 'dark',
    label: 'Dark Mode & Code Spotlight',
    filename: 'devboard://studio/code-spotlight (dark)',
    src: '/screenshots/devboard-studio-dark.png',
    alt: 'DevBoard Studio in Dark Mode highlighting specific lines of a TypeScript code block',
  },
  {
    id: 'annotations',
    label: 'Live Annotations',
    filename: 'devboard://studio/phase3_slidev_demo.md',
    src: '/screenshots/devboard-studio-light.png',
    alt: 'DevBoard Studio showing Markdown Slide Mode with active pen mode, highlight box, and arrow annotations',
  },
];

interface FeatureCard {
  readonly tag: string;
  readonly title: string;
  readonly description: string;
}

const FEATURES: readonly FeatureCard[] = [
  {
    tag: 'HTML DECKS',
    title: 'Interactive HTML Slides',
    description:
      'Drop any standalone .html presentation or live demo. Runs in an isolated sandbox while keeping per-slide annotation layers synced.',
  },
  {
    tag: 'MARKDOWN + MERMAID',
    title: 'Markdown Docs & Slide Mode',
    description:
      'Switch between scrollable docs and --- slides (S) with click-step code line spotlighting, Mermaid diagrams, and split-pane Quick Edit (M).',
  },
  {
    tag: 'CANVAS OVERLAY',
    title: 'Pens, Laser & Snapped Shapes',
    description:
      'Draw with Red, Blue, and Navy pens, Yellow Highlighter, glowing fading Laser Pointer (L), 45°-snapping Arrows (A), and Highlight Boxes (R).',
  },
  {
    tag: 'MEDIA & WHITEBOARD',
    title: 'Instant Screenshots & Whiteboards',
    description:
      'Paste screenshots directly with Cmd+V / Ctrl+V, drop PNG/JPG/WebP/SVG images, or spin up clean dot-grid whiteboards on the fly.',
  },
  {
    tag: 'PRESENTER TOOLS',
    title: 'Zoom, Pan & Clean Recording',
    description:
      'Zoom 50%–250%, Space+drag to pan, hide chrome with Fullstage (F), enter fullscreen (REC FULL), and export PNGs or portable .devboard.json decks.',
  },
  {
    tag: 'LOCAL-FIRST',
    title: 'Zero Backend. 100% Private.',
    description:
      'No accounts, no cloud uploads, no telemetry. Your workspace auto-saves locally in IndexedDB and works completely offline.',
  },
];

interface ShortcutItem {
  readonly keys: string;
  readonly label: string;
}

const SHORTCUTS: readonly ShortcutItem[] = [
  { keys: 'D', label: 'Toggle Pen Mode' },
  { keys: 'L', label: 'Laser Pointer' },
  { keys: 'A / R', label: 'Arrow / Box' },
  { keys: '← / →', label: 'Prev / Next Slide' },
  { keys: 'Shift + ← / →', label: 'Prev / Next Page' },
  { keys: 'S', label: 'Markdown Slide Mode' },
  { keys: 'M', label: 'Live Markdown Edit' },
  { keys: 'F', label: 'Fullstage Mode' },
];

export function MarketingPage(): ReactElement {
  const [activeTabId, setActiveTabId] = useState<ShowcaseTab['id']>('welcome');
  const activeTab: ShowcaseTab =
    SHOWCASE_TABS.find((tab) => tab.id === activeTabId) ?? DEFAULT_SHOWCASE_TAB;

  return (
    <div className="bg-dev-grid min-h-screen text-ink">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <div className="devboard-logo-wrap shrink-0">
              <Image
                src="/devboard%20logo%20-%201.svg"
                alt="DevBoard logo"
                width={26}
                height={26}
                className="h-6.5 w-6.5 object-contain"
              />
            </div>
            <span className="text-sm font-bold tracking-tight text-ink">
              DevBoard
            </span>
            <Badge variant="accent" className="hidden px-1.5 py-0 text-[10px] sm:inline-flex">
              {RELEASE_VERSION}
            </Badge>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 font-mono text-xs text-ink-muted md:flex"
          >
            <a href="#downloads" className="transition-colors hover:text-accent">
              Downloads
            </a>
            <a href="#features" className="transition-colors hover:text-accent">
              Features
            </a>
            <a href="#shortcuts" className="transition-colors hover:text-accent">
              Shortcuts
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-accent"
            >
              GitHub ↗
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded border border-accent bg-accent px-3 py-1.5 font-mono text-xs font-semibold text-ink-inverse transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span>Launch Web App</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 md:pt-20 md:pb-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="accent" className="mb-4 gap-2 px-3 py-1 text-[11px]">
              <span>LOCAL-FIRST</span>
              <span className="text-line">|</span>
              <span>WEB &amp; NATIVE DESKTOP</span>
              <span className="text-line">|</span>
              <span>NO ACCOUNT</span>
            </Badge>

            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-5xl sm:leading-[1.12]">
              Present HTML &amp; Markdown.{' '}
              <span className="text-accent">Annotate Live on Canvas.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
              DevBoard is a local-first interactive presentation canvas with live
              pen, laser, and shape tools — built for technical walkthroughs,
              live demos, and crisp screen recordings.
            </p>

            {/* Primary Distribution CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/studio"
                className="crisp-shadow-blue inline-flex items-center gap-2 rounded-md border border-accent bg-accent px-5 py-2.5 font-mono text-xs font-semibold text-ink-inverse transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-sm"
              >
                <span>Launch Web App</span>
                <span aria-hidden="true">→</span>
              </Link>

              <a
                href={MACOS_DMG_URL}
                className="crisp-shadow inline-flex items-center gap-2 rounded-md border border-line bg-canvas px-5 py-2.5 font-mono text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:text-sm"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.37 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.09-.52 2.72-1.3Z" />
                </svg>
                <span>Download for macOS</span>
                <span className="text-[11px] font-normal text-ink-muted">
                  ({RELEASE_VERSION})
                </span>
              </a>

              <span
                className="inline-flex items-center gap-2 rounded-md border border-dashed border-line bg-surface px-4 py-2.5 font-mono text-xs text-ink-muted"
                aria-label="Windows desktop app coming soon"
              >
                <svg
                  className="h-3.5 w-3.5 opacity-70"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M3 5.55 10.35 4.5v7.1H3V5.55Zm0 12.9 7.35 1.05v-7.1H3v6.05Zm8.25 1.18L21 21v-8.6h-9.75v7.23Zm0-15.26v7.23H21V3l-9.75 1.37Z" />
                </svg>
                <span>Windows · Coming Soon</span>
              </span>
            </div>
          </div>

          {/* Interactive Product Preview */}
          <div className="mt-12">
            <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
              {SHOWCASE_TABS.map((tab) => {
                const isActive = tab.id === activeTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    aria-pressed={isActive}
                    className={cn(
                      'cursor-pointer rounded border px-3 py-1.5 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                      isActive
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-canvas text-ink-muted hover:border-accent hover:text-ink',
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="crisp-shadow overflow-hidden rounded-lg border border-line bg-canvas">
              <WindowHeader
                className="py-2.5"
                left={
                  <>
                    <WindowDots />
                    <span className="ml-2 truncate font-mono text-xs font-semibold text-ink-muted">
                      {activeTab.filename}
                    </span>
                  </>
                }
                right={
                  <Link
                    href="/studio"
                    className="font-mono text-[11px] font-semibold text-accent hover:underline"
                  >
                    Try Live ↗
                  </Link>
                }
              />
              <div className="relative bg-surface">
                <Image
                  src={activeTab.src}
                  alt={activeTab.alt}
                  width={2880}
                  height={1800}
                  priority
                  className="block h-auto w-full"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Platforms / Distribution Section */}
        <section
          id="downloads"
          className="border-y border-line bg-surface/85 py-16 md:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <Badge variant="accent" className="mb-3">
                CHOOSE YOUR PLATFORM
              </Badge>
              <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Run in your browser or install natively
              </h2>
              <p className="mt-2 text-sm text-ink-muted sm:text-base">
                Same local-first experience everywhere — start immediately on the
                web or grab the lightweight Tauri v2 macOS app.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {/* Web App Card */}
              <div className="crisp-shadow flex flex-col justify-between rounded-lg border border-line bg-canvas p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-ink-muted">
                      BROWSER
                    </span>
                    <Badge variant="accent">AVAILABLE NOW</Badge>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-ink">
                    DevBoard Web App
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    Zero installation required. Open directly in Chrome, Safari,
                    Arc, or Firefox with automatic local IndexedDB persistence.
                  </p>
                  <ul className="mt-4 space-y-1.5 font-mono text-xs text-ink-body">
                    <li>• Instant launch, zero sign-up</li>
                    <li>• Works offline after first load</li>
                    <li>• Full pen, laser, Markdown &amp; HTML support</li>
                  </ul>
                </div>

                <div className="mt-6 border-t border-line-subtle pt-4">
                  <Link
                    href="/studio"
                    className="inline-flex w-full items-center justify-center gap-2 rounded border border-accent bg-accent px-4 py-2 font-mono text-xs font-semibold text-ink-inverse transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span>Open Web Studio</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>

              {/* macOS Native App Card */}
              <div className="crisp-shadow-blue flex flex-col justify-between rounded-lg border-2 border-accent bg-canvas p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-accent">
                      MACOS · APPLE SILICON
                    </span>
                    <Badge variant="solid">{RELEASE_VERSION}</Badge>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-ink">
                    macOS Native App
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    Built with Tauri v2 and native macOS WebKit. Ultra-lightweight
                    ~10 MB app bundle with crisp native windowing and offline
                    reliability.
                  </p>
                  <ul className="mt-4 space-y-1.5 font-mono text-xs text-ink-body">
                    <li>• Apple Silicon (M1 / M2 / M3 / M4)</li>
                    <li>• Native PDF slide decks (Apple PDFKit)</li>
                    <li>• Lightweight ~11 MB app, zero browser chrome</li>
                  </ul>
                </div>

                <div className="mt-6 flex flex-col gap-2 border-t border-line-subtle pt-4">
                  <a
                    href={MACOS_DMG_URL}
                    className="inline-flex w-full items-center justify-center gap-2 rounded border border-accent bg-accent px-4 py-2 font-mono text-xs font-semibold text-ink-inverse transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span>Download .dmg (Apple Silicon)</span>
                  </a>
                  <a
                    href={GITHUB_RELEASES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-center font-mono text-[11px] text-ink-muted transition-colors hover:text-accent"
                  >
                    View release notes on GitHub ↗
                  </a>
                </div>
              </div>

              {/* Windows Coming Soon Card */}
              <div className="flex flex-col justify-between rounded-lg border border-dashed border-line bg-surface p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-ink-muted">
                      WINDOWS 10 / 11
                    </span>
                    <Badge variant="neutral">COMING SOON</Badge>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-ink">
                    Windows Desktop App
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    Native Tauri v2 desktop installers (.exe NSIS &amp; .msi) for
                    Windows x64 are on the roadmap. In the meantime, use the Web
                    App in Edge or Chrome.
                  </p>
                  <ul className="mt-4 space-y-1.5 font-mono text-xs text-ink-muted">
                    <li>• Planned: x64 .exe &amp; .msi installers</li>
                    <li>• Powered by WebView2 + Tauri v2</li>
                    <li>• Same .devboard.json deck compatibility</li>
                  </ul>
                </div>

                <div className="mt-6 flex flex-col gap-2 border-t border-line-subtle pt-4">
                  <button
                    type="button"
                    disabled
                    className="inline-flex w-full cursor-not-allowed items-center justify-center rounded border border-line bg-surface-muted px-4 py-2 font-mono text-xs font-semibold text-ink-muted opacity-70"
                  >
                    Windows Build Coming Soon
                  </button>
                  <a
                    href={GITHUB_RELEASES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-center font-mono text-[11px] text-ink-muted transition-colors hover:text-accent"
                  >
                    Watch GitHub Releases for updates ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <div className="mb-10 max-w-2xl">
            <Badge variant="accent" className="mb-3">
              BUILT FOR TECHNICAL PRESENTERS
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Everything you need for live demos &amp; tutorials
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <article
                key={feature.title}
                className="crisp-shadow rounded-lg border border-line bg-canvas p-5 transition-colors hover:border-accent"
              >
                <span className="font-mono text-[10px] font-semibold tracking-wider text-accent">
                  {feature.tag}
                </span>
                <h3 className="mt-2 text-base font-bold text-ink">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Keyboard-First Strip */}
        <section
          id="shortcuts"
          className="border-y border-line bg-surface/85 py-14"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <Badge variant="neutral" className="mb-2">
                  KEYBOARD-FIRST WORKFLOW
                </Badge>
                <h2 className="text-xl font-bold text-ink sm:text-2xl">
                  Switch tools without breaking your flow
                </h2>
              </div>
              <Link
                href="/studio"
                className="font-mono text-xs font-semibold text-accent hover:underline"
              >
                Try all shortcuts in Studio →
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.keys}
                  className="flex items-center justify-between gap-3 rounded-md border border-line bg-canvas px-3.5 py-2.5"
                >
                  <span className="text-xs font-medium text-ink-body">
                    {item.label}
                  </span>
                  <kbd className="shrink-0 rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink">
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 md:py-20">
          <div className="crisp-shadow rounded-xl border border-line bg-canvas p-8 sm:p-10">
            <Badge variant="accent" className="mb-3">
              START PRESENTING IN SECONDS
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Drop a slide deck and start drawing.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-ink-muted sm:text-base">
              Open DevBoard directly in your browser or download the native macOS
              app. Free, local-first, and open source.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/studio"
                className="inline-flex items-center gap-2 rounded-md border border-accent bg-accent px-5 py-2.5 font-mono text-xs font-semibold text-ink-inverse transition-colors hover:bg-accent-hover sm:text-sm"
              >
                <span>Launch Web App</span>
                <span aria-hidden="true">→</span>
              </Link>
              <a
                href={MACOS_DMG_URL}
                className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-5 py-2.5 font-mono text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent sm:text-sm"
              >
                <span>Download macOS {RELEASE_VERSION}</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-canvas py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-mono text-xs text-ink-muted">
            <span className="font-bold text-ink">DevBoard</span>
            <span>·</span>
            <span>Local-first interactive presentation canvas</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-mono text-xs text-ink-muted">
            <Link href="/studio" className="transition-colors hover:text-accent">
              Web Studio
            </Link>
            <Link
              href="/design-system"
              className="transition-colors hover:text-accent"
            >
              Design System
            </Link>
            <a
              href={GITHUB_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-accent"
            >
              Releases
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-accent"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
