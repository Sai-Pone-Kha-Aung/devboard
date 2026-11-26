import { marked } from 'marked';

marked.setOptions({
  gfm: true,
  breaks: true,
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

interface ElementWithSetHTML extends Element {
  setHTML(
    html: string,
    options?: {
      sanitizer?: {
        elements?: string[];
        attributes?: string[];
      };
    },
  ): void;
}

function hasNativeSetHTML(el: Element): el is ElementWithSetHTML {
  return 'setHTML' in Element.prototype && 'setHTML' in el;
}

type DOMPurifyLike = {
  sanitize(
    dirty: string,
    config?: {
      ALLOWED_TAGS?: string[];
      ALLOWED_ATTR?: string[];
      ALLOW_ARIA_ATTR?: boolean;
      ALLOW_DATA_ATTR?: boolean;
      KEEP_CONTENT?: boolean;
    },
  ): string;
};

let domPurifyPromise: Promise<DOMPurifyLike> | null = null;

function loadDOMPurify(): Promise<DOMPurifyLike> {
  domPurifyPromise ??= import('dompurify').then(
    (mod) => (mod.default ?? mod) as unknown as DOMPurifyLike,
  );
  return domPurifyPromise;
}

export function parseMarkdownToRawHtml(mdText: string): string {
  try {
    const parsed = marked.parse(mdText);
    return typeof parsed === 'string' ? parsed : mdText;
  } catch {
    return `<pre>${mdText}</pre>`;
  }
}

export async function safeSetMarkdownHTML(
  el: HTMLElement,
  mdText: string,
): Promise<void> {
  const rawHtml = parseMarkdownToRawHtml(mdText);

  if (hasNativeSetHTML(el)) {
    el.setHTML(rawHtml, {
      sanitizer: {
        elements: MARKDOWN_ALLOWED_ELEMENTS,
        attributes: MARKDOWN_ALLOWED_ATTRIBUTES,
      },
    });
    return;
  }

  const DOMPurify = await loadDOMPurify();
  el.innerHTML = DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [...MARKDOWN_ALLOWED_ELEMENTS, '#text'],
    ALLOWED_ATTR: MARKDOWN_ALLOWED_ATTRIBUTES,
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
  });
}
