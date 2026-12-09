import { marked, type Tokens } from 'marked';

const HIGHLIGHT_CLASS_PREFIX = 'md-hl--';
const MAX_HIGHLIGHT_LINE = 10_000;
const MAX_HIGHLIGHT_STEPS = 100;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function encodeHighlightClass(spec: string): string {
  const cleaned = spec
    .replace(/\s+/g, '')
    .replace(/\|/g, '__')
    .replace(/,/g, '_')
    .replace(/\*/g, 'all')
    .replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.length > 0 ? `${HIGHLIGHT_CLASS_PREFIX}${cleaned}` : '';
}

export type LineHighlightStep = ReadonlySet<number> | 'all';

export function decodeHighlightSteps(className: string): LineHighlightStep[] {
  const token = className
    .split(/\s+/)
    .find((cls) => cls.startsWith(HIGHLIGHT_CLASS_PREFIX));
  if (!token) return [];

  const encoded = token.slice(HIGHLIGHT_CLASS_PREFIX.length);
  if (!encoded) return [];

  return encoded
    .split('__')
    .slice(0, MAX_HIGHLIGHT_STEPS)
    .map((stepStr): LineHighlightStep => {
      const trimmed = stepStr.trim().toLowerCase();
      if (!trimmed || trimmed === 'all' || trimmed === 'none') {
        return 'all';
      }
      const lines = new Set<number>();
      for (const part of trimmed.split('_')) {
        if (!part) continue;
        if (part.includes('-')) {
          const [startStr, endStr] = part.split('-');
          const start = Number.parseInt(startStr ?? '', 10);
          const end = Number.parseInt(endStr ?? '', 10);
          if (Number.isFinite(start) && Number.isFinite(end)) {
            const lo = Math.max(1, Math.min(start, end));
            const hi = Math.min(Math.max(start, end), MAX_HIGHLIGHT_LINE);
            for (let n = lo; n <= hi; n += 1) {
              lines.add(n);
            }
          }
        } else {
          const line = Number.parseInt(part, 10);
          if (Number.isFinite(line) && line >= 1 && line <= MAX_HIGHLIGHT_LINE) {
            lines.add(line);
          }
        }
      }
      return lines.size > 0 ? lines : 'all';
    });
}

marked.use({
  gfm: true,
  breaks: true,
  renderer: {
    code({ text, lang }: Tokens.Code): string {
      const info = (lang ?? '').trim();
      const match = info.match(/^([^\s{]+)?(?:\s*\{([^}]+)\})?/);
      const language = match?.[1]?.toLowerCase().replace(/[^a-z0-9_+-]/g, '') ?? '';
      const highlightSpec = match?.[2]?.trim() ?? '';
      const isMermaidSteps =
        language === 'mermaid' && /^(steps?|animate)$/i.test(highlightSpec);
      const preClass = isMermaidSteps
        ? 'md-mermaid-steps'
        : language !== 'mermaid' && highlightSpec
          ? encodeHighlightClass(highlightSpec)
          : '';
      const codeClass = language ? `language-${language}` : '';

      return `<pre${preClass ? ` class="${preClass}"` : ''}><code${codeClass ? ` class="${codeClass}"` : ''}>${escapeHtml(text)}</code></pre>\n`;
    },
  },
});

const MARKDOWN_ALLOWED_ELEMENTS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'del',
  's',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'a',
  'img',
  'input',
  'span',
  'div',
];

const MARKDOWN_ALLOWED_ATTRIBUTES = [
  'class',
  'href',
  'title',
  'src',
  'alt',
  'type',
  'checked',
  'disabled',
  'align',
  'target',
  'rel',
];

type DOMPurifyLike = {
  sanitize(
    dirty: string,
    config?: {
      ALLOWED_TAGS?: string[];
      ALLOWED_ATTR?: string[];
      ALLOWED_URI_REGEXP?: RegExp;
      ALLOW_ARIA_ATTR?: boolean;
      ALLOW_DATA_ATTR?: boolean;
      KEEP_CONTENT?: boolean;
    },
  ): string;
  addHook?(
    entryPoint: 'afterSanitizeAttributes',
    hook: (node: Element) => void,
  ): void;
};

const SAFE_URI_REGEXP =
  /^(?:(?:https?|mailto):|[#/]|data:image\/(?:png|jpeg|webp|gif);base64,)/i;

let domPurifyPromise: Promise<DOMPurifyLike> | null = null;
let domPurifyHookInstalled = false;

function loadDOMPurify(): Promise<DOMPurifyLike> {
  domPurifyPromise ??= import('dompurify').then((mod) => {
    const dp = (mod.default ?? mod) as unknown as DOMPurifyLike;
    if (!domPurifyHookInstalled && typeof dp.addHook === 'function') {
      dp.addHook('afterSanitizeAttributes', (node: Element) => {
        const tag = node.tagName.toLowerCase();
        if (tag === 'input') {
          if ((node.getAttribute('type') ?? '').toLowerCase() !== 'checkbox') {
            node.remove();
            return;
          }
          node.setAttribute('disabled', '');
        }
        if (tag === 'a' && node.getAttribute('target') === '_blank') {
          node.setAttribute('rel', 'noopener noreferrer');
        }
      });
      domPurifyHookInstalled = true;
    }
    return dp;
  });
  return domPurifyPromise;
}

function splitClickSegments(mdText: string): string[] {
  const lines = mdText.split(/\r?\n/);
  const segments: string[] = [];
  let current: string[] = [];
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      current.push(line);
      continue;
    }
    if (!inFence && /^\s*<!--\s*click\s*-->\s*$/i.test(line)) {
      segments.push(current.join('\n'));
      current = [];
      continue;
    }
    current.push(line);
  }
  segments.push(current.join('\n'));
  return segments;
}

export function countMarkdownSlideSteps(mdText: string): {
  readonly maxCodeSteps: number;
  readonly clickGroupCount: number;
  readonly totalSteps: number;
} {
  const lines = mdText.split(/\r?\n/);
  let inFence = false;
  let maxCodeSteps = 1;
  let clickGroupCount = 0;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*```(.*)$/);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        const info = (fenceMatch[1] ?? '').trim();
        const langMatch = info.match(/^([^\s{]+)?(?:\s*\{([^}]+)\})?/);
        const language = langMatch?.[1]?.toLowerCase() ?? '';
        const spec = langMatch?.[2]?.trim() ?? '';
        if (language !== 'mermaid' && spec.length > 0) {
          const stepCount = spec.split('|').length;
          if (stepCount > maxCodeSteps) {
            maxCodeSteps = stepCount;
          }
        }
      } else {
        inFence = false;
      }
      continue;
    }

    if (!inFence && /^\s*<!--\s*click\s*-->\s*$/i.test(line)) {
      clickGroupCount += 1;
    }
  }

  return {
    maxCodeSteps,
    clickGroupCount,
    totalSteps: Math.max(maxCodeSteps - 1, 0) + clickGroupCount,
  };
}

export function parseMarkdownToRawHtml(
  mdText: string,
  options?: { readonly enableClicks?: boolean },
): string {
  try {
    if (options?.enableClicks) {
      const segments = splitClickSegments(mdText);
      if (segments.length > 1) {
        return segments
          .map((segment, idx) => {
            const parsed = marked.parse(segment);
            const html = typeof parsed === 'string' ? parsed : segment;
            if (idx === 0) return html;
            return `<div class="md-click-group md-click-step-${idx}">${html}</div>`;
          })
          .join('\n');
      }
    }
    const parsed = marked.parse(mdText);
    return typeof parsed === 'string' ? parsed : mdText;
  } catch {
    return `<pre>${escapeHtml(mdText)}</pre>`;
  }
}

export async function safeSetMarkdownHTML(
  el: HTMLElement,
  mdText: string,
  options?: { readonly enableClicks?: boolean },
): Promise<void> {
  const rawHtml = parseMarkdownToRawHtml(mdText, options);

  const DOMPurify = await loadDOMPurify();
  el.innerHTML = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [...MARKDOWN_ALLOWED_ELEMENTS, '#text'],
    ALLOWED_ATTR: MARKDOWN_ALLOWED_ATTRIBUTES,
    ALLOWED_URI_REGEXP: SAFE_URI_REGEXP,
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
  });
}

export function wrapHighlightedCodeLines(highlightedHtml: string): string {
  const rawLines = highlightedHtml.split('\n');
  if (rawLines.length > 1 && rawLines[rawLines.length - 1] === '') {
    rawLines.pop();
  }

  const openTags: string[] = [];
  return rawLines
    .map((line, index) => {
      const prefix = openTags.join('');
      const tagRegex = /<\/?span(?:\s+class="hljs-[^"]*")?>/gi;
      let match: RegExpExecArray | null;
      while ((match = tagRegex.exec(line)) !== null) {
        const tag = match[0];
        if (tag.startsWith('</')) {
          openTags.pop();
        } else {
          openTags.push(tag);
        }
      }
      const suffix = '</span>'.repeat(openTags.length);
      const content = `${prefix}${line}${suffix}` || '&nbsp;';
      return `<span class="md-code-line" data-line="${index + 1}">${content}</span>`;
    })
    .join('');
}
