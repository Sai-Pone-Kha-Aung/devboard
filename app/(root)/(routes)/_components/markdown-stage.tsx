'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type RefObject,
} from 'react';
import { Badge, Button, WindowFrame, WindowHeader } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';

type HljsCore = typeof import('highlight.js/lib/core').default;
let hljsPromise: Promise<HljsCore> | null = null;

function loadHighlightJs(): Promise<HljsCore> {
  hljsPromise ??= Promise.all([
    import('highlight.js/lib/core'),
    import('highlight.js/lib/languages/typescript'),
    import('highlight.js/lib/languages/javascript'),
    import('highlight.js/lib/languages/json'),
    import('highlight.js/lib/languages/bash'),
    import('highlight.js/lib/languages/shell'),
    import('highlight.js/lib/languages/python'),
    import('highlight.js/lib/languages/rust'),
    import('highlight.js/lib/languages/go'),
    import('highlight.js/lib/languages/css'),
    import('highlight.js/lib/languages/scss'),
    import('highlight.js/lib/languages/xml'),
    import('highlight.js/lib/languages/sql'),
    import('highlight.js/lib/languages/yaml'),
    import('highlight.js/lib/languages/markdown'),
    import('highlight.js/lib/languages/diff'),
    import('highlight.js/lib/languages/java'),
    import('highlight.js/lib/languages/c'),
    import('highlight.js/lib/languages/cpp'),
    import('highlight.js/lib/languages/dockerfile'),
    import('highlight.js/lib/languages/graphql'),
  ]).then(
    ([
      core,
      typescript,
      javascript,
      json,
      bash,
      shell,
      python,
      rust,
      go,
      css,
      scss,
      xml,
      sql,
      yaml,
      markdown,
      diff,
      java,
      c,
      cpp,
      dockerfile,
      graphql,
    ]) => {
      const hljs = core.default;
      hljs.registerLanguage('typescript', typescript.default);
      hljs.registerLanguage('ts', typescript.default);
      hljs.registerLanguage('tsx', typescript.default);
      hljs.registerLanguage('javascript', javascript.default);
      hljs.registerLanguage('js', javascript.default);
      hljs.registerLanguage('jsx', javascript.default);
      hljs.registerLanguage('json', json.default);
      hljs.registerLanguage('bash', bash.default);
      hljs.registerLanguage('sh', bash.default);
      hljs.registerLanguage('shell', shell.default);
      hljs.registerLanguage('python', python.default);
      hljs.registerLanguage('py', python.default);
      hljs.registerLanguage('rust', rust.default);
      hljs.registerLanguage('rs', rust.default);
      hljs.registerLanguage('go', go.default);
      hljs.registerLanguage('css', css.default);
      hljs.registerLanguage('scss', scss.default);
      hljs.registerLanguage('xml', xml.default);
      hljs.registerLanguage('html', xml.default);
      hljs.registerLanguage('sql', sql.default);
      hljs.registerLanguage('yaml', yaml.default);
      hljs.registerLanguage('yml', yaml.default);
      hljs.registerLanguage('markdown', markdown.default);
      hljs.registerLanguage('md', markdown.default);
      hljs.registerLanguage('diff', diff.default);
      hljs.registerLanguage('java', java.default);
      hljs.registerLanguage('c', c.default);
      hljs.registerLanguage('cpp', cpp.default);
      hljs.registerLanguage('dockerfile', dockerfile.default);
      hljs.registerLanguage('graphql', graphql.default);
      return hljs;
    },
  );
  return hljsPromise;
}
import {
  applyMermaidStepState,
  renderMermaidBlocks,
} from '../_lib/mermaid-render';
import {
  countMarkdownSlideSteps,
  decodeHighlightSteps,
  safeSetMarkdownHTML,
  wrapHighlightedCodeLines,
} from '../_lib/sanitize-markdown';
import type { MarkdownPage } from '../_lib/types';

interface MarkdownStageProps {
  readonly page: MarkdownPage;
  readonly penMode: boolean;
  readonly isEditing: boolean;
  readonly clickStep: number;
  readonly scrollContainerRef: RefObject<HTMLDivElement | null>;
  readonly onMaxStepsChange?: (totalSteps: number) => void;
  readonly onToggleEdit: () => void;
  readonly onUpdateContent: (content: string) => void;
  readonly onToggleFullstage: () => void;
  readonly onToggleSlideMode: () => void;
  readonly onPrevSlide: () => void;
  readonly onNextSlide: () => void;
  readonly onRemove: () => void;
}

export function MarkdownStage({
  page,
  penMode,
  isEditing,
  clickStep,
  scrollContainerRef,
  onMaxStepsChange,
  onToggleEdit,
  onUpdateContent,
  onToggleFullstage,
  onToggleSlideMode,
  onPrevSlide,
  onNextSlide,
  onRemove,
}: MarkdownStageProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const theme = useTheme();
  const [renderVersion, setRenderVersion] = useState(0);
  const [diagramStepCount, setDiagramStepCount] = useState(0);
  const [editFullDoc, setEditFullDoc] = useState(false);
  const [spotlightState, setSpotlightState] = useState<{
    readonly scopeKey: string;
    readonly byBlock: Readonly<Record<number, readonly number[]>>;
  }>({ scopeKey: '', byBlock: {} });

  const hasMultipleSlides = page.slides.length > 1;
  const isSlideView = page.slideMode && hasMultipleSlides;
  const editingActiveSlide = isSlideView && !editFullDoc;
  const slideScopeKey = `${page.id}:${page.mdSlideIndex}:${String(page.slideMode)}`;
  const manualSpotlights = useMemo(
    () =>
      spotlightState.scopeKey === slideScopeKey ? spotlightState.byBlock : {},
    [slideScopeKey, spotlightState],
  );
  const activeMdText = isSlideView
    ? (page.slides[page.mdSlideIndex] ?? page.content)
    : page.content;
  const editorValue = editingActiveSlide ? activeMdText : page.content;

  const handleEditorChange = useCallback(
    (nextText: string): void => {
      if (editingActiveSlide) {
        const updatedSlides = page.slides.map((slide, idx) =>
          idx === page.mdSlideIndex ? nextText : slide,
        );
        onUpdateContent(updatedSlides.join('\n---\n'));
      } else {
        onUpdateContent(nextText);
      }
    },
    [editingActiveSlide, onUpdateContent, page.mdSlideIndex, page.slides],
  );

  const stepMeta = useMemo(() => {
    if (!isSlideView) return null;
    const base = countMarkdownSlideSteps(activeMdText);
    const codeExtra = Math.max(base.maxCodeSteps - 1, 0);
    const diagramExtra = Math.max(diagramStepCount - 1, 0);
    return {
      codeExtra,
      diagramExtra,
      clickGroupCount: base.clickGroupCount,
      totalSteps: codeExtra + diagramExtra + base.clickGroupCount,
    };
  }, [activeMdText, diagramStepCount, isSlideView]);

  useEffect(() => {
    onMaxStepsChange?.(stepMeta?.totalSteps ?? 0);
  }, [onMaxStepsChange, stepMeta?.totalSteps]);

  useEffect(() => {
    if (isEditing) {
      editorRef.current?.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    let cancelled = false;
    const el = containerRef.current;
    if (!el) return;

    const renderMarkdown = async (): Promise<void> => {
      await safeSetMarkdownHTML(el, activeMdText, {
        enableClicks: isSlideView,
      });
      if (cancelled) return;

      const codeBlocks = Array.from(el.querySelectorAll('pre > code')).filter(
        (block): block is HTMLElement =>
          block instanceof HTMLElement &&
          !block.classList.contains('language-mermaid'),
      );

      if (codeBlocks.length > 0) {
        const hljs = await loadHighlightJs();
        if (cancelled) return;

        let codeBlockIndex = 0;
        codeBlocks.forEach((block) => {
          hljs.highlightElement(block);
          block.innerHTML = wrapHighlightedCodeLines(block.innerHTML);

          const preEl = block.parentElement;
          if (preEl) {
            preEl.dataset.codeBlockIndex = String(codeBlockIndex);
          }
          codeBlockIndex += 1;
        });
      }

      const maxDiagramSteps = await renderMermaidBlocks(
        el,
        () => cancelled,
        theme,
      );
      if (cancelled) return;

      setDiagramStepCount(maxDiagramSteps);
      setRenderVersion((v) => v + 1);
    };

    const delayMs = isEditing ? 150 : 0;
    const timer = window.setTimeout(() => {
      void renderMarkdown();
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeMdText, isEditing, isSlideView, theme]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const codeStepCount = stepMeta?.codeExtra ?? 0;
    const diagramStepExtra = stepMeta?.diagramExtra ?? 0;

    el.querySelectorAll('pre[data-code-block-index]').forEach((preEl) => {
      if (!(preEl instanceof HTMLElement)) return;
      const blockIndex = Number.parseInt(
        preEl.dataset.codeBlockIndex ?? '-1',
        10,
      );
      const manualLines = manualSpotlights[blockIndex];
      const steps = decodeHighlightSteps(preEl.className);

      let activeLines: ReadonlySet<number> | null = null;
      if (manualLines && manualLines.length > 0) {
        activeLines = new Set(manualLines);
      } else if (steps.length > 0) {
        const stepIdx = isSlideView
          ? Math.min(clickStep, steps.length - 1)
          : 0;
        const spec = steps[stepIdx];
        if (spec && spec !== 'all') {
          activeLines = spec;
        }
      }

      const lineEls = preEl.querySelectorAll('.md-code-line');
      lineEls.forEach((lineEl) => {
        if (!(lineEl instanceof HTMLElement)) return;
        const lineNum = Number.parseInt(lineEl.dataset.line ?? '0', 10);
        if (activeLines) {
          const isHighlighted = activeLines.has(lineNum);
          lineEl.classList.toggle('is-highlighted', isHighlighted);
          lineEl.classList.toggle('is-dimmed', !isHighlighted);
        } else {
          lineEl.classList.remove('is-highlighted', 'is-dimmed');
        }
      });
    });

    el.querySelectorAll('.md-mermaid-stepped[data-mermaid-steps]').forEach(
      (wrapperEl) => {
        if (!(wrapperEl instanceof HTMLElement)) return;
        const total = Number.parseInt(
          wrapperEl.dataset.mermaidSteps ?? '0',
          10,
        );
        if (total <= 1) return;
        const activeDiagramStep = Math.max(
          0,
          Math.min(clickStep - codeStepCount, total - 1),
        );
        applyMermaidStepState(wrapperEl, activeDiagramStep, !isSlideView);
      },
    );

    el.querySelectorAll('.md-click-group').forEach((groupEl) => {
      if (!(groupEl instanceof HTMLElement)) return;
      const stepMatch = groupEl.className.match(/md-click-step-(\d+)/);
      const groupIdx = stepMatch?.[1] ? Number.parseInt(stepMatch[1], 10) : 1;
      const requiredStep = codeStepCount + diagramStepExtra + groupIdx;
      const revealed = !isSlideView || clickStep >= requiredStep;
      groupEl.classList.toggle('is-hidden', !revealed);
      groupEl.classList.toggle('is-revealed', revealed);
    });
  }, [clickStep, isSlideView, manualSpotlights, renderVersion, stepMeta]);

  const handlePreviewClick = useCallback(
    (e: MouseEvent<HTMLDivElement>): void => {
      if (penMode) return;
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const lineEl = target.closest('.md-code-line');
      if (!(lineEl instanceof HTMLElement)) return;
      const preEl = lineEl.closest('pre[data-code-block-index]');
      if (!(preEl instanceof HTMLElement)) return;

      const blockIndex = Number.parseInt(
        preEl.dataset.codeBlockIndex ?? '-1',
        10,
      );
      const lineNum = Number.parseInt(lineEl.dataset.line ?? '0', 10);
      if (blockIndex < 0 || lineNum <= 0) return;

      setSpotlightState((prev) => {
        const base = prev.scopeKey === slideScopeKey ? prev.byBlock : {};
        const current = base[blockIndex] ?? [];
        let nextLines: readonly number[];
        if (e.shiftKey) {
          const exists = current.includes(lineNum);
          nextLines = exists
            ? current.filter((n) => n !== lineNum)
            : [...current, lineNum];
        } else if (current.length === 1 && current[0] === lineNum) {
          nextLines = [];
        } else {
          nextLines = [lineNum];
        }
        return {
          scopeKey: slideScopeKey,
          byBlock: { ...base, [blockIndex]: nextLines },
        };
      });
    },
    [penMode, slideScopeKey],
  );

  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onToggleEdit();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const nextValue = `${editorValue.slice(0, start)}  ${editorValue.slice(end)}`;
      handleEditorChange(nextValue);
      requestAnimationFrame(() => {
        textarea.selectionStart = start + 2;
        textarea.selectionEnd = start + 2;
      });
    }
  };

  const hasSteps = Boolean(stepMeta && stepMeta.totalSteps > 0);
  const canStepPrev =
    page.mdSlideIndex > 0 || (isSlideView && clickStep > 0);
  const canStepNext =
    page.mdSlideIndex < page.slides.length - 1 ||
    (isSlideView && Boolean(stepMeta && clickStep < stepMeta.totalSteps));

  return (
    <WindowFrame
      fullstage={page.fullstage}
      maxWidthClass={isEditing ? 'max-w-7xl' : 'max-w-5xl'}
    >
      <WindowHeader
        left={
          <>
            <Badge variant="solid" className="px-1.5 text-[10px] font-bold">
              MD
            </Badge>
            <span className="truncate font-mono text-xs font-semibold text-ink">
              {page.title}
            </span>
          </>
        }
        right={
          <>
            <Button
              variant={isEditing ? 'active' : 'ghost'}
              size="sm"
              mono
              onClick={onToggleEdit}
              title="Toggle Live Markdown Quick-Edit (M)"
              className="text-[11px]"
            >
              {isEditing ? 'Done (M)' : 'Edit (M)'}
            </Button>
            {hasMultipleSlides && (
              <Button
                variant={page.slideMode ? 'active' : 'ghost'}
                size="sm"
                mono
                onClick={onToggleSlideMode}
                title="Toggle Slide Mode (S)"
                className="text-[11px]"
              >
                {page.slideMode ? 'Slide Mode (S)' : 'Doc Mode (S)'}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              mono
              onClick={onToggleFullstage}
              title="Toggle Fullstage (F)"
              className="text-[11px]"
            >
              {page.fullstage ? 'Fit Card (F)' : 'Fullstage (F)'}
            </Button>
            <Button
              variant="danger"
              size="sm"
              mono
              onClick={onRemove}
              className="text-[11px]"
            >
              Remove
            </Button>
          </>
        }
      />

      <div
        className={cn(
          'min-h-0 min-w-0 flex-1 overflow-hidden',
          isEditing
            ? 'grid grid-cols-1 grid-rows-2 md:grid-cols-2 md:grid-rows-1'
            : 'flex',
        )}
      >
        {isEditing && (
          <div className="flex min-h-0 min-w-0 flex-col border-b border-line bg-surface md:border-r md:border-b-0">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line-subtle px-3 py-1.5">
              <span className="truncate font-mono text-[10px] font-semibold text-ink-muted">
                {editingActiveSlide
                  ? `SLIDE ${page.mdSlideIndex + 1} / ${page.slides.length} SOURCE`
                  : `MARKDOWN SOURCE · ${page.slides.length} ${page.slides.length === 1 ? 'SLIDE' : 'SLIDES'}`}
              </span>
              <div className="flex shrink-0 items-center gap-2">
                {isSlideView && (
                  <button
                    type="button"
                    onClick={() => setEditFullDoc((prev) => !prev)}
                    className="cursor-pointer rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    {editFullDoc ? 'Edit Active Slide' : 'Edit Full Doc'}
                  </button>
                )}
                <span className="hidden font-mono text-[10px] text-ink-muted xl:inline">
                  --- slides · ```mermaid · {'{1-2|4-6}'}
                </span>
              </div>
            </div>
            <textarea
              ref={editorRef}
              value={editorValue}
              onChange={(e) => handleEditorChange(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              spellCheck={false}
              aria-label="Markdown source editor"
              className="min-h-0 w-full flex-1 resize-none overflow-y-auto bg-canvas p-4 font-mono text-xs leading-relaxed text-ink select-text focus:outline-none"
            />
          </div>
        )}

        <div
          ref={scrollContainerRef}
          className={cn(
            'flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto p-6 select-text md:p-8',
          )}
        >
          <div
            ref={containerRef}
            onClick={handlePreviewClick}
            className={cn(
              'md-content mx-auto w-full min-w-0',
              isSlideView && !isEditing && 'my-auto',
              !penMode && 'md-interactive-code',
              isSlideView
                ? page.fullstage
                  ? 'md-slide-mode max-w-4xl'
                  : 'md-slide-mode max-w-3xl'
                : page.fullstage
                  ? 'max-w-5xl'
                  : 'max-w-4xl',
            )}
          />
        </div>
      </div>

      {isSlideView && (
        <div className="flex shrink-0 items-center justify-between border-t border-line-subtle bg-surface px-4 py-2">
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={onPrevSlide}
            disabled={!canStepPrev}
            className="font-normal text-ink"
          >
            ← Prev
          </Button>
          <span className="font-mono text-xs text-ink-muted">
            MD Slide {page.mdSlideIndex + 1} / {page.slides.length}
            {hasSteps && stepMeta
              ? ` · Step ${clickStep + 1} / ${stepMeta.totalSteps + 1}`
              : ''}
          </span>
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={onNextSlide}
            disabled={!canStepNext}
            className="font-normal text-ink"
          >
            Next →
          </Button>
        </div>
      )}
    </WindowFrame>
  );
}
