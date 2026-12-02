import type { BoardPage } from './types';

export const SAMPLE_MARKDOWN = `# DevBoard — Markdown Presentation Demo

**HTML** နဲ့ **Markdown (.md)** ဖိုင်တွေကို Upload လုပ်ပြီး \`D\` ခလုတ်နှိပ်ကာ Pen နဲ့ တိုက်ရိုက် ရှင်းပြနိုင်ပါတယ်။

> Tip: အပေါ်ဘားက **Slide Mode** ကို နှိပ်ကြည့်ပါ — \`---\` ပါတဲ့နေရာတွေကို Slide တစ်ခုချင်းစီ အလိုအလျောက် ခွဲပေးပါတယ်။

---

## 1. Code Line Highlighting & Click Focus

\`\`\`javascript {1-2|4-6|all}
// Interactive Pen Mode Toggle (press → or Space in Slide Mode)
function togglePenMode(active) {
  const canvas = document.getElementById('draw-canvas');
  canvas.style.pointerEvents = active ? 'auto' : 'none';
  console.log('Pen Mode:', active ? 'ON' : 'OFF');
}
\`\`\`

<!-- click -->

* **Interact Mode (Default):** Click any code line to spotlight it, scroll, or interact with HTML buttons.
* **Pen Mode (\`D\`):** Draw with Red, Blue, Navy, Highlighter, Laser (\`L\`), Arrow (\`A\`), or Box (\`R\`).

---

## 2. Client-Side Mermaid Architecture

\`\`\`mermaid
flowchart LR
  Input["Drop HTML / MD / IMG"] --> Stage["DevBoard Stage"]
  Stage --> Overlay["Live Pen Overlay"]
  Stage --> Storage["IndexedDB Auto-Save"]
  Stage --> Export[".devboard.json Export"]
\`\`\`

Press \`M\` to live-edit this diagram or \`O\` to open the Visual Overview Grid.

---

## 3. Keyboard Shortcuts Summary

| Shortcut | Action | Description |
| :--- | :--- | :--- |
| \`D\` | Toggle Pen | Draw Mode နှင့် Interact Mode ပြောင်းရန် |
| \`P\` / \`O\` | Pages / Grid | Page Manager Drawer နှင့် Visual Overview Grid ဖွင့်ရန် |
| \`M\` | Quick Edit | Markdown ကို Split-Pane ဖြင့် တိုက်ရိုက်ပြင်ရန် |
| \`1\` - \`4\` | Colors | Red, Blue, Navy, Yellow Highlighter ရွေးရန် |
| \`L\` / \`A\` / \`R\` | Tools | Laser Pointer, Arrow, Highlight Box |
| \`Z\` / \`Y\` / \`C\` | History | Undo, Redo, Clear Canvas |
`;

export const SAMPLE_HTML = `<!DOCTYPE html>
<html lang="my">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: 'Inter', 'Noto Sans Myanmar', sans-serif; }
  </style>
</head>
<body class="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
  <div class="w-full max-w-lg bg-white border border-slate-300 rounded-lg p-6" style="box-shadow: 3px 3px 0px #E2E8F0;">
    <div class="flex items-center justify-between mb-4">
      <span class="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">INTERACTIVE HTML DEMO</span>
      <span id="statusBadge" class="font-mono text-xs text-slate-600">State: Ready</span>
    </div>
    <h1 class="text-xl font-bold mb-2">Interact Mode vs Pen Mode စမ်းသပ်ရန်</h1>
    <p class="text-sm text-slate-600 mb-5 leading-relaxed">
      Pen Mode ပိတ်ထားချိန်မှာ အောက်က ခလုတ်တွေကို ပုံမှန်အတိုင်း နှိပ်လို့ရပါတယ်။ ပြီးရင် <strong>D</strong> နှိပ်ပြီး ဒီ Card အပေါ်မှာ Pen နဲ့ ဝိုင်းပြကြည့်ပါ။
    </p>
    <div class="bg-slate-50 border border-slate-200 rounded-md p-4 flex items-center justify-between mb-4">
      <div>
        <div class="text-xs font-mono text-slate-600">LIVE COUNTER</div>
        <div id="countVal" class="text-3xl font-bold font-mono text-blue-700">0</div>
      </div>
      <div class="flex items-center gap-2">
        <button onclick="updateCount(-1)" class="px-3 py-1.5 rounded border border-slate-300 bg-white hover:border-blue-700 font-mono text-sm font-bold">-</button>
        <button onclick="updateCount(1)" class="px-4 py-1.5 rounded bg-blue-700 text-white hover:bg-blue-800 font-mono text-sm font-bold">+1 Increment</button>
      </div>
    </div>
    <button onclick="toggleThemeAccent()" class="w-full py-2 rounded border border-slate-900 bg-slate-900 text-white text-xs font-mono font-semibold">
      Toggle Accent Color
    </button>
  </div>
  <script>
    let count = 0;
    let blueMode = true;
    function updateCount(delta) {
      count += delta;
      document.getElementById('countVal').textContent = count;
      document.getElementById('statusBadge').textContent = 'Updated: ' + count;
    }
    function toggleThemeAccent() {
      blueMode = !blueMode;
      document.getElementById('countVal').style.color = blueMode ? '#0052CC' : '#059669';
    }
  </script>
</body>
</html>`;

export function splitMarkdownSlides(content: string): string[] {
  return content.split(/\r?\n---\r?\n/);
}

const DEMO_SLIDEV_MARKDOWN = `# Phase 3 Interactive Demo Deck

Try every **Phase 3** feature right from this deck:

* Press **\`→\`** or **\`Space\`** to step through code highlights & \`<!-- click -->\` reveals
* Press **\`M\`** to open **Live Markdown Quick-Edit** (split-pane)
* Press **\`P\`** for the **Page Manager Drawer** (rename, duplicate, reorder)
* Press **\`O\`** for the **Visual Overview Grid** (jump to any page or slide)

---

## 1. Code Line Highlighting & Click-Step Focus

Press **\`→\`** or **\`Space\`** to step through \`{1-3|5-7|9-11|all}\`, or **click any code line** (with Pen Mode off) to spotlight it.

\`\`\`ts {1-3|5-7|9-11|all}
// Step 1: Parse Slidev-style fence highlight specs
const spec = decodeHighlightSteps('md-hl--1-3__5-7');
const activeLines = spec[clickStep];

// Step 2: Highlight active lines & dim the rest
line.classList.toggle('is-highlighted', activeLines.has(num));
line.classList.toggle('is-dimmed', !activeLines.has(num));

// Step 3: Render Mermaid diagrams lazily on the client
await renderMermaidBlocks(container, () => cancelled);
console.log('Zero-server Slidev-style deck ready!');
\`\`\`

<!-- click -->

> **Progressive Reveal (\`<!-- click -->\`):** This callout appeared after stepping through the code ranges above!

<!-- click -->

* Hold **\`Shift + Click\`** on code lines to spotlight multiple lines at once.

---

## 2. Step-by-Step Mermaid Flowchart

Press **\`→\`** or **\`Space\`** to walk through each node and animated edge (\`\`\`mermaid {steps}\`\`\`).

\`\`\`mermaid {steps}
flowchart LR
  MD["Markdown (.md)"] --> Parser["marked + Sanitizer"]
  Parser --> Code["Code Line Focus"]
  Parser --> Mermaid["Lazy Mermaid SVG"]
  Code --> Stage["DevBoard Stage"]
  Mermaid --> Stage
  Stage --> Draw["Live Pen Overlay (D)"]
\`\`\`

Press **\`M\`** to edit this Mermaid diagram live — incomplete syntax safely falls back to the source view until valid.

---

## 3. Step-by-Step Sequence Diagram

Press **\`→\`** or **\`Space\`** to reveal each message one by one.

\`\`\`mermaid {steps}
sequenceDiagram
  participant User
  participant Studio as DevBoard Studio
  participant IDB as IndexedDB
  User->>Studio: Edit Markdown (M) or Draw (D)
  Studio->>Studio: Live Split-Pane Preview
  Studio-->>IDB: Debounced Auto-Save (400ms)
  User->>Studio: Open Overview Grid (O)
  Studio-->>User: Jump to Any Page or Slide
\`\`\`
`;

const DEMO_ARCHITECTURE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
  <rect width="960" height="540" fill="#F8FAFC"/>
  <rect x="24" y="24" width="912" height="492" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
  <text x="56" y="76" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" font-weight="700" fill="#0052CC">DEVBOARD // SAMPLE ARCHITECTURE DIAGRAM (IMG STAGE)</text>
  <text x="56" y="108" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="700" fill="#0F172A">Local-First Presentation Pipeline</text>
  <rect x="56" y="156" width="240" height="120" rx="10" fill="#EFF6FF" stroke="#0052CC" stroke-width="2"/>
  <text x="176" y="206" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#0F172A">1. Input Sources</text>
  <text x="176" y="236" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" fill="#475569">HTML · MD · IMG · JSON</text>
  <line x1="296" y1="216" x2="352" y2="216" stroke="#0052CC" stroke-width="3"/>
  <polygon points="352,208 368,216 352,224" fill="#0052CC"/>
  <rect x="368" y="156" width="240" height="120" rx="10" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
  <text x="488" y="206" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#0F172A">2. Interactive Stage</text>
  <text x="488" y="236" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" fill="#475569">Pen · Laser · Zoom · Steps</text>
  <line x1="608" y1="216" x2="664" y2="216" stroke="#0052CC" stroke-width="3"/>
  <polygon points="664,208 680,216 664,224" fill="#0052CC"/>
  <rect x="680" y="156" width="224" height="120" rx="10" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>
  <text x="792" y="206" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#0F172A">3. Local Safety</text>
  <text x="792" y="236" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" fill="#475569">IndexedDB · .devboard.json</text>
  <rect x="56" y="330" width="848" height="136" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="2" stroke-dasharray="6 6"/>
  <text x="480" y="388" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="#334155">Press D to annotate directly on this Image Stage — or press O to view it in the Overview Grid</text>
  <text x="480" y="420" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" fill="#64748B">Try Arrow (A), Highlight Box (R), Laser Pointer (L), and Zoom (+/-)</text>
</svg>`;

export function createPhase3DemoPages(): BoardPage[] {
  const stamp = Date.now();
  const imageDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(DEMO_ARCHITECTURE_SVG)}`;

  return [
    {
      id: `demo-md-${stamp}`,
      type: 'markdown',
      title: 'phase3_slidev_demo.md',
      content: DEMO_SLIDEV_MARKDOWN,
      fullstage: false,
      slideMode: true,
      mdSlideIndex: 0,
      slides: splitMarkdownSlides(DEMO_SLIDEV_MARKDOWN),
      strokesBySlide: {},
      redoBySlide: {},
    },
    {
      id: `demo-html-${stamp + 1}`,
      type: 'html',
      title: 'interactive_demo.html',
      content: SAMPLE_HTML,
      fullstage: false,
      activeSlideKey: 'default',
      hasInternalSlides: false,
      strokesBySlide: {},
      redoBySlide: {},
    },
    {
      id: `demo-img-${stamp + 2}`,
      type: 'image',
      title: 'architecture_diagram.svg',
      dataUrl: imageDataUrl,
      fullstage: false,
      strokesBySlide: {},
      redoBySlide: {},
    },
    {
      id: `demo-blank-${stamp + 3}`,
      type: 'blank',
      title: 'Whiteboard 1',
      strokesBySlide: {},
      redoBySlide: {},
    },
  ];
}

export function injectShortcutBridge(rawHtml: string): string {
  const bridgeScript = `
<script>
(function() {
  function getSlideNodes() {
    return Array.from(document.querySelectorAll('.slide, [data-slide], section.present, section.past, section.future'));
  }

  function detectSlideKey() {
    var slides = getSlideNodes();
    if (slides.length > 0) {
      var active =
        document.querySelector('.slide.active, [data-slide].active, .slide[aria-current="page"], section.present') ||
        slides.find(function(el) {
          return el.classList.contains('active') || el.getAttribute('aria-current') === 'page';
        });
      if (active) {
        var explicit = active.getAttribute('data-index') || active.getAttribute('data-slide') || active.id;
        return explicit ? 'slide-' + explicit : 'slide-' + slides.indexOf(active);
      }
    }
    if (window.location.hash) {
      return 'hash-' + window.location.hash;
    }
    return 'default';
  }

  var lastSlideKey = null;
  var lastHasInternalSlides = null;
  function notifySlideChange() {
    var nextKey = detectSlideKey();
    var hasInternalSlides = getSlideNodes().length > 1;
    if (nextKey !== lastSlideKey || hasInternalSlides !== lastHasInternalSlides) {
      lastSlideKey = nextKey;
      lastHasInternalSlides = hasInternalSlides;
      window.parent.postMessage({
        type: 'devboard-slide-change',
        slideKey: nextKey,
        hasInternalSlides: hasInternalSlides
      }, '*');
    }
  }

  function startSlideObserver() {
    notifySlideChange();
    if (!document.body || typeof MutationObserver === 'undefined') return;
    var observer = new MutationObserver(function() {
      notifySlideChange();
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'aria-current', 'data-active', 'data-state'],
      subtree: true
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startSlideObserver);
  } else {
    startSlideObserver();
  }
  window.addEventListener('hashchange', notifySlideChange);
  window.addEventListener('popstate', notifySlideChange);

  var dispatchingSyntheticSlideNav = false;

  window.addEventListener('message', function(e) {
    if (!e.data || e.data.type !== 'devboard-navigate-slide') return;
    var key = e.data.delta > 0 ? 'ArrowRight' : 'ArrowLeft';
    dispatchingSyntheticSlideNav = true;
    try {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true }));
    } finally {
      dispatchingSyntheticSlideNav = false;
    }
  });

  document.addEventListener('keydown', function(e) {
    if (dispatchingSyntheticSlideNav) return;
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;
    var key = e.key.toLowerCase();
    var isUndoOrRedo = (e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y');
    var isCtrlZoom = (e.ctrlKey || e.metaKey) && (key === '=' || key === '+' || key === '-' || key === '0');
    var isPageSwitch = (e.shiftKey && (key === 'arrowleft' || key === 'arrowright')) || key === 'pageup' || key === 'pagedown';
    var hasInternalSlides = getSlideNodes().length > 1;
    var shortcutKeys = hasInternalSlides
      ? ['d', '1', '2', '3', '4', 'e', 'l', 'a', 'r', 'z', 'y', 'c', 'f', 's', 'p', 'o', 'm', '[', ']', '=', '+', '-', '0']
      : ['d', '1', '2', '3', '4', 'e', 'l', 'a', 'r', 'z', 'y', 'c', 'f', 's', 'p', 'o', 'm', '[', ']', '=', '+', '-', '0', 'arrowleft', 'arrowright'];
    var isSingleShortcut = !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && shortcutKeys.indexOf(key) !== -1;
    if (isUndoOrRedo || isCtrlZoom || isPageSwitch || isSingleShortcut) {
      e.preventDefault();
      window.parent.postMessage({ type: 'devboard-keydown', key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }, '*');
    }
  });
})();
</script>`;

  if (/<\/body>/i.test(rawHtml)) {
    return rawHtml.replace(/<\/body>/i, `${bridgeScript}</body>`);
  }
  return `${rawHtml}${bridgeScript}`;
}
