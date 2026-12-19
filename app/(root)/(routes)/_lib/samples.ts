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
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: #f8fafc;
      color: #0f172a;
      font-family: 'Inter', 'Noto Sans Myanmar', -apple-system, BlinkMacSystemFont, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      width: 100%;
      max-width: 512px;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 24px;
      box-shadow: 3px 3px 0px #e2e8f0;
    }
    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .badge {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 4px;
      background: #eff6ff;
      color: #1d4ed8;
      border: 1px solid #bfdbfe;
    }
    .status {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      color: #475569;
    }
    h1 {
      font-size: 20px;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .desc {
      font-size: 14px;
      color: #475569;
      margin-bottom: 20px;
      line-height: 1.625;
    }
    .counter-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
    }
    .counter-label {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      color: #475569;
    }
    .counter-val {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 30px;
      font-weight: 700;
      color: #1d4ed8;
    }
    .btn-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    button {
      cursor: pointer;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      transition: background-color 120ms ease, border-color 120ms ease;
    }
    .btn-minus {
      padding: 6px 12px;
      border-radius: 4px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 14px;
      font-weight: 700;
    }
    .btn-minus:hover { border-color: #1d4ed8; }
    .btn-plus {
      padding: 6px 16px;
      border-radius: 4px;
      border: 1px solid #1d4ed8;
      background: #1d4ed8;
      color: #ffffff;
      font-size: 14px;
      font-weight: 700;
    }
    .btn-plus:hover { background: #1e40af; }
    .btn-accent {
      width: 100%;
      padding: 8px 12px;
      border-radius: 4px;
      border: 1px solid #0f172a;
      background: #0f172a;
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
    }
    .btn-accent:hover { background: #1e293b; }
  </style>
</head>
<body>
  <div class="card">
    <div class="card-top">
      <span class="badge">INTERACTIVE HTML DEMO</span>
      <span id="statusBadge" class="status">State: Ready</span>
    </div>
    <h1>Interact Mode vs Pen Mode စမ်းသပ်ရန်</h1>
    <p class="desc">
      Pen Mode ပိတ်ထားချိန်မှာ အောက်က ခလုတ်တွေကို ပုံမှန်အတိုင်း နှိပ်လို့ရပါတယ်။ ပြီးရင် <strong>D</strong> နှိပ်ပြီး ဒီ Card အပေါ်မှာ Pen နဲ့ ဝိုင်းပြကြည့်ပါ။
    </p>
    <div class="counter-box">
      <div>
        <div class="counter-label">LIVE COUNTER</div>
        <div id="countVal" class="counter-val">0</div>
      </div>
      <div class="btn-row">
        <button onclick="updateCount(-1)" class="btn-minus">-</button>
        <button onclick="updateCount(1)" class="btn-plus">+1 Increment</button>
      </div>
    </div>
    <button onclick="toggleThemeAccent()" class="btn-accent">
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
  function sanitizeKey(raw) {
    var cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_#./:-]+/g, '-').slice(0, 120);
    return cleaned || 'default';
  }

  function getSlideNodes() {
    var nodes = Array.from(document.querySelectorAll('.slide, [data-slide], [data-slide-index], section.present, section.past, section.future'));
    if (nodes.length > 1) return nodes;
    var byId = Array.from(document.querySelectorAll('section[id^="slide"], div[id^="slide"], article[id^="slide"]'));
    if (byId.length > 1) return byId;
    return nodes;
  }

  function isElementVisible(el) {
    if (!el || el.hidden || el.getAttribute('aria-hidden') === 'true') return false;
    var style = window.getComputedStyle(el);
    if (!style || style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity || '1') <= 0.01) {
      return false;
    }
    var rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function findBestViewportSlide(slides) {
    var vw = window.innerWidth || 1;
    var vh = window.innerHeight || 1;
    var best = null;
    var bestArea = 0;
    for (var i = 0; i < slides.length; i += 1) {
      var el = slides[i];
      if (!isElementVisible(el)) continue;
      var r = el.getBoundingClientRect();
      var overlapW = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
      var overlapH = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      var area = overlapW * overlapH;
      if (area > bestArea) {
        bestArea = area;
        best = el;
      }
    }
    return best;
  }

  function getPaginationButtons() {
    var selectors = [
      '#pagination-bar button',
      '.pagination button',
      '.page-btn',
      '.slide-btn',
      '.slide-dot',
      '[role="tablist"] [role="tab"]'
    ];
    for (var i = 0; i < selectors.length; i += 1) {
      var btns = Array.from(document.querySelectorAll(selectors[i])).filter(function(el) {
        var text = (el.textContent || '').trim();
        return text !== '<' && text !== '>' && text !== '←' && text !== '→' && text !== '‹' && text !== '›';
      });
      if (btns.length > 1) return btns;
    }
    return [];
  }

  function detectSlideKey() {
    var slides = getSlideNodes();
    if (slides.length > 0) {
      var active =
        document.querySelector('.slide.active, .slide.current, .slide.is-active, .slide.show, .slide.visible, [data-slide].active, [data-slide][data-active="true"], [data-slide-index].active, .slide[aria-current="page"], section.present') ||
        slides.find(function(el) {
          return (
            el.classList.contains('active') ||
            el.classList.contains('current') ||
            el.classList.contains('is-active') ||
            el.getAttribute('aria-current') === 'page' ||
            el.getAttribute('data-active') === 'true' ||
            el.getAttribute('data-state') === 'active'
          );
        });

      if (!active && slides.length > 1) {
        var visibleSlides = slides.filter(isElementVisible);
        if (visibleSlides.length === 1) {
          active = visibleSlides[0];
        } else if (visibleSlides.length > 1) {
          active = findBestViewportSlide(visibleSlides);
        }
      }

      if (active) {
        var explicit = active.getAttribute('data-index') || active.getAttribute('data-slide-index') || active.getAttribute('data-slide') || active.id;
        return sanitizeKey(explicit ? 'slide-' + explicit : 'slide-' + slides.indexOf(active));
      }
    }
    if (window.location.hash) {
      return sanitizeKey('hash-' + window.location.hash);
    }
    var pageBtns = getPaginationButtons();
    if (pageBtns.length > 1) {
      var activeBtn = pageBtns.find(function(el) {
        return (
          el.classList.contains('active') ||
          el.classList.contains('current') ||
          el.classList.contains('is-active') ||
          el.getAttribute('aria-current') === 'page' ||
          el.getAttribute('aria-current') === 'step' ||
          el.getAttribute('aria-selected') === 'true' ||
          el.getAttribute('data-active') === 'true'
        );
      });
      if (activeBtn) {
        var btnIdx = pageBtns.indexOf(activeBtn);
        var btnLabel = (activeBtn.textContent || '').trim();
        return sanitizeKey(btnLabel ? 'page-' + btnLabel : 'page-' + btnIdx);
      }
    }
    var counter = document.querySelector('#slideCounter, #slide-counter, .slide-counter, .slide-number, [data-slide-counter]');
    if (counter && counter.textContent && counter.textContent.trim()) {
      return sanitizeKey('counter-' + counter.textContent.trim());
    }
    return 'default';
  }

  var lastSlideKey = null;
  var lastHasInternalSlides = null;
  var notifyScheduled = false;

  function notifySlideChangeNow() {
    notifyScheduled = false;
    var nextKey = detectSlideKey();
    var hasInternalSlides = getSlideNodes().length > 1 || getPaginationButtons().length > 1 || Boolean(window.location.hash);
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

  function scheduleNotifySlideChange() {
    if (notifyScheduled) return;
    notifyScheduled = true;
    window.requestAnimationFrame(notifySlideChangeNow);
  }

  function startSlideObserver() {
    notifySlideChangeNow();
    if (!document.body || typeof MutationObserver === 'undefined') return;
    var observer = new MutationObserver(scheduleNotifySlideChange);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'aria-current', 'data-active', 'data-state', 'data-index', 'data-slide'],
      childList: true,
      characterData: true,
      subtree: true
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startSlideObserver);
  } else {
    startSlideObserver();
  }
  window.addEventListener('hashchange', scheduleNotifySlideChange);
  window.addEventListener('popstate', scheduleNotifySlideChange);
  window.addEventListener('transitionend', scheduleNotifySlideChange, true);
  window.addEventListener('scroll', scheduleNotifySlideChange, true);
  document.addEventListener('click', function() {
    scheduleNotifySlideChange();
    window.setTimeout(notifySlideChangeNow, 80);
  }, true);

  var dispatchingSyntheticSlideNav = false;

  window.addEventListener('message', function(e) {
    if (e.source !== window.parent) return;
    if (!e.data || e.data.type !== 'devboard-navigate-slide') return;
    var key = e.data.delta > 0 ? 'ArrowRight' : 'ArrowLeft';
    dispatchingSyntheticSlideNav = true;
    try {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: key, code: key, bubbles: true, cancelable: true }));
    } finally {
      dispatchingSyntheticSlideNav = false;
    }
    scheduleNotifySlideChange();
    window.setTimeout(notifySlideChangeNow, 80);
  });

  document.addEventListener('keydown', function(e) {
    if (dispatchingSyntheticSlideNav) return;
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;
    var key = e.key.toLowerCase();
    var isUndoOrRedo = (e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y');
    var isCtrlZoom = (e.ctrlKey || e.metaKey) && (key === '=' || key === '+' || key === '-' || key === '0');
    var isPageSwitch = (e.shiftKey && (key === 'arrowleft' || key === 'arrowright')) || key === 'pageup' || key === 'pagedown';
    var shortcutKeys = ['d', '1', '2', '3', '4', 'e', 'l', 'a', 'r', 'z', 'y', 'c', 'f', 's', 'p', 'o', 'm', '[', ']', '=', '+', '-', '0'];
    var isSingleShortcut = !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && shortcutKeys.indexOf(key) !== -1;
    if (isUndoOrRedo || isCtrlZoom || isPageSwitch || isSingleShortcut) {
      e.preventDefault();
      window.parent.postMessage({ type: 'devboard-keydown', key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }, '*');
      return;
    }
    if (key === 'arrowleft' || key === 'arrowright' || key === ' ' || key === 'home' || key === 'end') {
      scheduleNotifySlideChange();
      window.setTimeout(notifySlideChangeNow, 80);
    }
  });
})();
</script>`;

  const bodyCloseIndex = rawHtml.toLowerCase().lastIndexOf('</body>');
  if (bodyCloseIndex !== -1) {
    return `${rawHtml.slice(0, bodyCloseIndex)}${bridgeScript}${rawHtml.slice(bodyCloseIndex)}`;
  }
  return `${rawHtml}${bridgeScript}`;
}
