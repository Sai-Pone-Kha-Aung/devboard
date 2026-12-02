import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactElement } from 'react';
import {
  Badge,
  Button,
  Divider,
  ThemeToggle,
  WindowDots,
  WindowFrame,
  WindowHeader,
} from '@/components/ui';

export const metadata: Metadata = {
  title: 'Design System — DevBoard',
  description:
    'Living design system tokens, typography, and reusable UI primitives for DevBoard.',
};

interface TokenSpec {
  readonly name: string;
  readonly token: string;
  readonly hex: string;
  readonly swatchClass: string;
}

const COLOR_TOKENS: readonly TokenSpec[] = [
  { name: 'Canvas', token: 'bg-canvas / --ds-canvas', hex: '#FFFFFF', swatchClass: 'bg-canvas' },
  { name: 'Surface', token: 'bg-surface / --ds-surface', hex: '#F8FAFC', swatchClass: 'bg-surface' },
  { name: 'Surface Muted', token: 'bg-surface-muted / --ds-surface-muted', hex: '#F1F5F9', swatchClass: 'bg-surface-muted' },
  { name: 'Ink Primary', token: 'text-ink / --ds-ink', hex: '#0F172A', swatchClass: 'bg-ink' },
  { name: 'Ink Body', token: 'text-ink-body / --ds-ink-body', hex: '#334155', swatchClass: 'bg-ink-body' },
  { name: 'Ink Muted', token: 'text-ink-muted / --ds-ink-muted', hex: '#475569', swatchClass: 'bg-ink-muted' },
  { name: 'Border Default', token: 'border-line / --ds-border', hex: '#CBD5E1', swatchClass: 'bg-line' },
  { name: 'Border Subtle', token: 'border-line-subtle / --ds-border-subtle', hex: '#E2E8F0', swatchClass: 'bg-line-subtle' },
  { name: 'Accent Primary', token: 'bg-accent / --ds-accent', hex: '#0052CC', swatchClass: 'bg-accent' },
  { name: 'Accent Hover', token: 'bg-accent-hover / --ds-accent-hover', hex: '#0043A8', swatchClass: 'bg-accent-hover' },
  { name: 'Accent Soft', token: 'bg-accent-soft / --ds-accent-soft', hex: '#EFF6FF', swatchClass: 'bg-accent-soft' },
  { name: 'Danger', token: 'text-danger / --ds-danger', hex: '#DC2626', swatchClass: 'bg-danger' },
];

const PEN_TOKENS: readonly TokenSpec[] = [
  { name: 'Pen Red', token: 'bg-pen-red / --ds-pen-red', hex: '#EF4444', swatchClass: 'bg-pen-red' },
  { name: 'Pen Blue', token: 'bg-pen-blue / --ds-pen-blue', hex: '#2563EB', swatchClass: 'bg-pen-blue' },
  { name: 'Pen Navy', token: 'bg-pen-navy / --ds-pen-navy', hex: '#0F172A', swatchClass: 'bg-pen-navy' },
  { name: 'Highlighter', token: 'bg-pen-highlighter / --ds-pen-highlighter', hex: '#FACC15', swatchClass: 'bg-pen-highlighter' },
];

export default function DesignSystemPage(): ReactElement {
  return (
    <div className="bg-dev-grid min-h-screen text-ink">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-canvas px-6">
        <div className="flex items-center gap-2.5">
          <Badge variant="solid" className="h-7 w-7 justify-center px-0 text-xs">
            DB
          </Badge>
          <span className="text-sm font-semibold text-ink">
            DevBoard Design System
          </span>
          <Badge variant="accent">v1.0</Badge>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
          >
            ← Back to Studio
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-6 py-10">
        <section>
          <Badge variant="accent" className="mb-3">
            FOUNDATIONS // SINGLE SOURCE OF TRUTH
          </Badge>
          <h1 className="text-3xl font-bold text-ink">
            DevBoard UI Architecture &amp; Tokens
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Crisp retro-minimalist developer aesthetic built on 3-tier CSS custom
            properties, Tailwind v4 semantic utilities, and composable React 19
            primitives.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-mono text-xs font-semibold tracking-wider text-ink-muted uppercase">
            01 // Color Tokens
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_TOKENS.map((item) => (
              <div
                key={item.name}
                className="crisp-shadow flex items-center gap-3 rounded-lg border border-line bg-canvas p-3"
              >
                <span
                  className={`h-10 w-10 shrink-0 rounded border border-line ${item.swatchClass}`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink">
                    {item.name}{' '}
                    <span className="font-mono font-normal text-ink-muted">
                      {item.hex}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[11px] text-ink-muted">
                    {item.token}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PEN_TOKENS.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-2.5 rounded-lg border border-line bg-canvas p-3"
              >
                <span
                  className={`h-6 w-6 shrink-0 rounded-full border border-line ${item.swatchClass}`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-ink">
                    {item.name}
                  </div>
                  <div className="truncate font-mono text-[10px] text-ink-muted">
                    {item.hex}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-mono text-xs font-semibold tracking-wider text-ink-muted uppercase">
            02 // Typography (Inter + Noto Sans Myanmar + JetBrains Mono)
          </h2>
          <div className="crisp-shadow space-y-4 rounded-lg border border-line bg-canvas p-6">
            <div>
              <span className="font-mono text-[11px] text-ink-muted">
                DISPLAY / H1
              </span>
              <p className="text-3xl font-bold text-ink">
                Interactive Canvas Presentation Board
              </p>
            </div>
            <Divider orientation="horizontal" />
            <div>
              <span className="font-mono text-[11px] text-ink-muted">
                BURMESE / MYANMAR FRIENDLY
              </span>
              <p className="text-base text-ink-body">
                HTML နှင့် Markdown (.md) ဖိုင်များကို Upload လုပ်ပြီး Pen ဖြင့်
                တိုက်ရိုက် ရေးဆွဲရှင်းပြနိုင်သော Board App
              </p>
            </div>
            <Divider orientation="horizontal" />
            <div>
              <span className="font-mono text-[11px] text-ink-muted">
                MONOSPACE / UI CHROME
              </span>
              <p className="font-mono text-sm text-accent">
                LOCAL-FIRST // D: Pen | 1-4: Color | F: Fullstage | S: Slide
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-mono text-xs font-semibold tracking-wider text-ink-muted uppercase">
            03 // UI Primitives
          </h2>
          <div className="crisp-shadow space-y-6 rounded-lg border border-line bg-canvas p-6">
            <div className="space-y-2">
              <div className="font-mono text-[11px] text-ink-muted">
                BUTTON VARIANTS
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" mono>
                  + Primary
                </Button>
                <Button variant="secondary" mono>
                  Secondary
                </Button>
                <Button variant="ghost" mono>
                  Ghost
                </Button>
                <Button variant="active" mono>
                  Active State
                </Button>
                <Button variant="danger" mono>
                  Remove
                </Button>
                <Button variant="secondary" size="pill" mono>
                  1
                </Button>
                <Button variant="primary" size="pill" mono>
                  2
                </Button>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
              </div>
            </div>

            <Divider orientation="horizontal" />

            <div className="space-y-2">
              <div className="font-mono text-[11px] text-ink-muted">
                BADGE VARIANTS
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">WELCOME</Badge>
                <Badge variant="neutral">HTML</Badge>
                <Badge variant="accent">DEVBOARD STUDIO</Badge>
                <Badge variant="solid">MD</Badge>
                <Badge variant="solid">DB</Badge>
              </div>
            </div>

            <Divider orientation="horizontal" />

            <div className="space-y-2">
              <div className="font-mono text-[11px] text-ink-muted">
                WINDOW FRAME CHROME
              </div>
              <WindowFrame className="h-auto">
                <WindowHeader
                  left={
                    <>
                      <WindowDots />
                      <span className="ml-1 font-mono text-xs font-semibold text-ink">
                        preview_component.tsx
                      </span>
                    </>
                  }
                  right={
                    <>
                      <Button variant="ghost" size="sm" mono className="text-[11px]">
                        Fullstage (F)
                      </Button>
                      <Button variant="danger" size="sm" mono className="text-[11px]">
                        Remove
                      </Button>
                    </>
                  }
                />
                <div className="p-5 text-sm text-ink-muted">
                  Composable window chrome shared across Welcome, HTML, and
                  Markdown presentation stages.
                </div>
              </WindowFrame>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
