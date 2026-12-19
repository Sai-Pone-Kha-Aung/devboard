'use client';

import type { ReactElement } from 'react';
import { Badge, Button, WindowDots, WindowHeader } from '@/components/ui';
import { isTauriDesktop } from '../_lib/pdf-native';

interface WelcomeStageProps {
  readonly onChooseFiles: () => void;
  readonly onLoadFullDemo: () => void;
  readonly onLoadSampleMarkdown: () => void;
  readonly onLoadSampleHtml: () => void;
  readonly onAddBlankBoard: () => void;
}

export function WelcomeStage({
  onChooseFiles,
  onLoadFullDemo,
  onLoadSampleMarkdown,
  onLoadSampleHtml,
  onAddBlankBoard,
}: WelcomeStageProps): ReactElement {
  return (
    <section className="flex w-full max-w-4xl flex-col items-center gap-6">
      <div className="max-w-3xl text-center">
        <Badge variant="accent" className="mb-3 gap-2 px-3 py-1 text-xs">
          <span>DEVBOARD STUDIO</span>
          <span className="text-line">|</span>
          <span>HTML &amp; MARKDOWN CANVAS</span>
        </Badge>
        <h1 className="text-2xl font-bold text-ink md:text-3xl lg:text-4xl">
          DevBoard — <span className="text-accent">Interactive Canvas Board</span>
        </h1>
        <p className="mt-2 text-sm text-ink-muted md:text-base">
          HTML နှင့် Markdown (.md) ဖိုင်များကို Upload လုပ်ပြီး Pen ဖြင့် တိုက်ရိုက်
          ရေးဆွဲရှင်းပြနိုင်သော Board App
        </p>
      </div>

      <div className="crisp-shadow w-full overflow-hidden rounded-lg border border-line bg-canvas">
        <WindowHeader
          className="py-2.5"
          left={
            <>
              <WindowDots />
              <span className="ml-2 font-mono text-xs font-semibold text-ink-muted">
                workspace/upload
              </span>
            </>
          }
          right={
            <span className="font-mono text-[11px] text-accent">
              LOCAL-FIRST // NO SERVER
            </span>
          }
        />

        <div className="p-6 md:p-8">
          <div
            role="button"
            tabIndex={0}
            onClick={onChooseFiles}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onChooseFiles();
              }
            }}
            className="cursor-pointer rounded-lg border-2 border-dashed border-line bg-surface p-8 text-center transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <div className="crisp-shadow mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-md border border-accent bg-canvas font-mono text-lg font-bold text-accent">
              ↑
            </div>
            <div className="text-base font-bold text-ink">
              Drag &amp; Drop HTML, Markdown, Images, or Decks here
            </div>
            <p className="mt-1 mb-4 text-xs text-ink-muted">
              ဖိုင်ရွေးချယ်ပါ (.html, .md,
              {isTauriDesktop() ? ' .pdf,' : ''} .png, .jpg, .webp, .svg, .devboard.json)
              သို့မဟုတ် Screenshot ကို <kbd className="rounded border border-line bg-canvas px-1 py-0.5 font-mono text-[10px]">Ctrl+V</kbd> / <kbd className="rounded border border-line bg-canvas px-1 py-0.5 font-mono text-[10px]">Cmd+V</kbd> ဖြင့် တိုက်ရိုက် Paste လုပ်ပါ
            </p>
            <span className="inline-block rounded border border-accent bg-accent px-4 py-2 font-mono text-xs font-semibold text-ink-inverse transition-colors hover:bg-accent-hover">
              Choose Files
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-5">
            <span className="font-mono text-xs text-ink-muted">QUICK DEMOS:</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="md" onClick={onLoadFullDemo}>
                Launch Multi-Page Demo
              </Button>
              <Button variant="secondary" size="md" onClick={onLoadSampleMarkdown}>
                Sample Markdown
              </Button>
              <Button variant="secondary" size="md" onClick={onLoadSampleHtml}>
                Sample HTML
              </Button>
              <Button variant="ghost" size="md" onClick={onAddBlankBoard}>
                + Blank Whiteboard
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
