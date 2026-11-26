export const SAMPLE_MARKDOWN = `# DevBoard — Markdown Presentation Demo

**HTML** နဲ့ **Markdown (.md)** ဖိုင်တွေကို Upload လုပ်ပြီး \`D\` ခလုတ်နှိပ်ကာ Pen နဲ့ တိုက်ရိုက် ရှင်းပြနိုင်ပါတယ်။

> Tip: အပေါ်ဘားက **Slide Mode** ကို နှိပ်ကြည့်ပါ — \`---\` ပါတဲ့နေရာတွေကို Slide တစ်ခုချင်းစီ အလိုအလျောက် ခွဲပေးပါတယ်။

---

## 1. Code Highlighting & Developer Notes

\`\`\`javascript
// Interactive Pen Mode Toggle
function togglePenMode(active) {
  const canvas = document.getElementById('draw-canvas');
  canvas.style.pointerEvents = active ? 'auto' : 'none';
  console.log('Pen Mode:', active ? 'ON' : 'OFF');
}
\`\`\`

* **Interact Mode (Default):** Scroll ဆွဲလို့ရမယ်၊ HTML button တွေ နှိပ်လို့ရမယ်။
* **Pen Mode (\`D\`):** စာတွေအပေါ်မှာ Red, Blue, Navy, Highlighter တို့နဲ့ ဝိုင်းပြနိုင်မယ်။

---

## 2. Keyboard Shortcuts Summary

| Shortcut | Action | Description |
| :--- | :--- | :--- |
| \`D\` | Toggle Pen | Draw Mode နှင့် Interact Mode ပြောင်းရန် |
| \`1\` - \`4\` | Colors | Red, Blue, Navy, Yellow Highlighter ရွေးရန် |
| \`E\` | Eraser | ရေးဆွဲထားသည်များ ဖျက်ရန် |
| \`Z\` | Undo | နောက်ဆုံးဆွဲထားသော မျဉ်းကို ပြန်ဖျက်ရန် |
| \`C\` | Clear | လက်ရှိ Page ပေါ်က Drawing အားလုံးရှင်းရန် |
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
      ? ['d', '1', '2', '3', '4', 'e', 'l', 'a', 'r', 'z', 'y', 'c', 'f', 's', '[', ']', '=', '+', '-', '0']
      : ['d', '1', '2', '3', '4', 'e', 'l', 'a', 'r', 'z', 'y', 'c', 'f', 's', '[', ']', '=', '+', '-', '0', 'arrowleft', 'arrowright'];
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
