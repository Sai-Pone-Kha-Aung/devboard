import type { ThemeMode } from '@/lib/theme';

type MermaidApi = typeof import('mermaid').default;
type DOMPurifySvg = {
  sanitize(
    dirty: string,
    config?: {
      USE_PROFILES?: { svg?: boolean; svgFilters?: boolean };
      FORBID_TAGS?: string[];
    },
  ): string;
};

let mermaidPromise: Promise<MermaidApi> | null = null;
let domPurifySvgPromise: Promise<DOMPurifySvg> | null = null;
let initializedTheme: ThemeMode | null = null;
let mermaidCounter = 0;

function loadMermaid(): Promise<MermaidApi> {
  mermaidPromise ??= import('mermaid').then((mod) => mod.default);
  return mermaidPromise;
}

function loadDOMPurifySvg(): Promise<DOMPurifySvg> {
  domPurifySvgPromise ??= import('dompurify').then(
    (mod) => (mod.default ?? mod) as unknown as DOMPurifySvg,
  );
  return domPurifySvgPromise;
}

function extractFlowchartNodeKey(nodeEl: Element): string | null {
  const id = nodeEl.id || '';
  const match = id.match(/^flowchart-(.+?)-\d+$/);
  return match?.[1] ?? null;
}

function extractEdgeEndpoints(edgeEl: Element): {
  readonly from: string;
  readonly to: string;
} | null {
  const id = edgeEl.id || '';
  // Mermaid v12 edge ids look like "L_Input_Stage_0" or "L-Input-Stage-0"
  const match = id.match(/^L[_-](.+?)[_-](.+?)[_-]\d+$/);
  if (match?.[1] && match?.[2]) {
    return { from: match[1], to: match[2] };
  }
  return null;
}

function annotateFlowchartSteps(svg: SVGElement): number {
  const nodes = Array.from(svg.querySelectorAll('g.node'));
  if (nodes.length <= 1) return 0;

  const nodeStepByKey = new Map<string, number>();
  nodes.forEach((node, idx) => {
    node.setAttribute('data-mermaid-step', String(idx));
    node.setAttribute('data-mermaid-role', 'node');
    const key = extractFlowchartNodeKey(node);
    if (key) {
      nodeStepByKey.set(key, idx);
    }
  });

  const edgePaths = Array.from(
    svg.querySelectorAll('path.flowchart-link, g.edgePath'),
  );
  const edgeLabels = Array.from(svg.querySelectorAll('g.edgeLabel'));

  edgePaths.forEach((edgeEl, edgeIdx) => {
    const endpoints = extractEdgeEndpoints(edgeEl);
    let stepIdx = Math.min(edgeIdx + 1, nodes.length - 1);
    if (endpoints) {
      const fromStep = nodeStepByKey.get(endpoints.from);
      const toStep = nodeStepByKey.get(endpoints.to);
      if (fromStep !== undefined && toStep !== undefined) {
        stepIdx = Math.max(fromStep, toStep);
      } else if (toStep !== undefined) {
        stepIdx = toStep;
      }
    }
    edgeEl.setAttribute('data-mermaid-step', String(stepIdx));
    edgeEl.setAttribute('data-mermaid-role', 'edge');

    const label = edgeLabels[edgeIdx];
    if (label) {
      label.setAttribute('data-mermaid-step', String(stepIdx));
      label.setAttribute('data-mermaid-role', 'label');
    }
  });

  return nodes.length;
}

function annotateSequenceSteps(svg: SVGElement): number {
  const msgLines = Array.from(
    svg.querySelectorAll(
      'line.messageLine0, line.messageLine1, path.messageLine0, path.messageLine1',
    ),
  );
  const msgTexts = Array.from(svg.querySelectorAll('text.messageText'));

  const count = Math.max(msgLines.length, msgTexts.length);
  if (count <= 1) return 0;

  msgLines.forEach((el, idx) => {
    el.setAttribute('data-mermaid-step', String(idx));
    el.setAttribute('data-mermaid-role', 'edge');
  });
  msgTexts.forEach((el, idx) => {
    el.setAttribute('data-mermaid-step', String(idx));
    el.setAttribute('data-mermaid-role', 'label');
  });

  return count;
}

function annotateDiagramSteps(svg: SVGElement): number {
  if (svg.querySelector('line.messageLine0, line.messageLine1, text.messageText')) {
    return annotateSequenceSteps(svg);
  }
  if (svg.querySelector('g.node')) {
    return annotateFlowchartSteps(svg);
  }
  const genericItems = Array.from(
    svg.querySelectorAll('g.statediagram-state, g.classGroup, g.er.entityBox'),
  );
  if (genericItems.length <= 1) return 0;
  genericItems.forEach((el, idx) => {
    el.setAttribute('data-mermaid-step', String(idx));
    el.setAttribute('data-mermaid-role', 'node');
  });
  return genericItems.length;
}

export function applyMermaidStepState(
  wrapper: HTMLElement,
  activeStep: number,
  showAll: boolean,
): void {
  const stepped = wrapper.querySelectorAll('[data-mermaid-step]');
  stepped.forEach((el) => {
    const step = Number.parseInt(el.getAttribute('data-mermaid-step') ?? '0', 10);
    if (showAll) {
      el.classList.remove(
        'md-mermaid-step-hidden',
        'md-mermaid-step-past',
        'md-mermaid-step-active',
      );
      return;
    }

    const isHidden = step > activeStep;
    const isActive = step === activeStep;
    const isPast = step < activeStep;

    el.classList.toggle('md-mermaid-step-hidden', isHidden);
    el.classList.toggle('md-mermaid-step-active', isActive);
    el.classList.toggle('md-mermaid-step-past', isPast);
  });
}

export async function renderMermaidBlocks(
  container: HTMLElement,
  isCancelled: () => boolean,
  theme: ThemeMode = 'light',
): Promise<number> {
  const codeBlocks = Array.from(
    container.querySelectorAll('pre > code.language-mermaid'),
  );
  if (codeBlocks.length === 0) return 0;

  const mermaid = await loadMermaid();
  if (isCancelled()) return 0;

  if (initializedTheme !== theme) {
    mermaid.initialize({
      startOnLoad: false,
      theme: theme === 'dark' ? 'dark' : 'neutral',
      securityLevel: 'strict',
      suppressErrorRendering: true,
      fontFamily: 'var(--font-inter), sans-serif',
    });
    initializedTheme = theme;
  }

  let maxDiagramSteps = 0;

  for (const codeEl of codeBlocks) {
    if (isCancelled()) return maxDiagramSteps;
    const preEl = codeEl.parentElement;
    if (!preEl || !preEl.parentElement) continue;

    const source = codeEl.textContent?.trim() ?? '';
    if (!source) continue;

    const enableSteps = preEl.classList.contains('md-mermaid-steps');

    mermaidCounter += 1;
    const renderId = `devboard-mermaid-${mermaidCounter}`;

    try {
      const [{ svg }, DOMPurify] = await Promise.all([
        mermaid.render(renderId, source),
        loadDOMPurifySvg(),
      ]);
      if (isCancelled()) return maxDiagramSteps;

      const wrapper = document.createElement('div');
      wrapper.className = enableSteps
        ? 'md-mermaid md-mermaid-stepped'
        : 'md-mermaid';
      wrapper.innerHTML = DOMPurify.sanitize(svg, {
        USE_PROFILES: { svg: true, svgFilters: true },
        FORBID_TAGS: ['script', 'iframe', 'object', 'embed'],
      });

      if (enableSteps) {
        const svgEl = wrapper.querySelector('svg');
        if (svgEl) {
          const totalSteps = annotateDiagramSteps(svgEl);
          if (totalSteps > 1) {
            wrapper.dataset.mermaidSteps = String(totalSteps);
            if (totalSteps > maxDiagramSteps) {
              maxDiagramSteps = totalSteps;
            }
          }
        }
      }

      preEl.replaceWith(wrapper);
    } catch (err) {
      document.getElementById(`d${renderId}`)?.remove();
      document.getElementById(renderId)?.remove();
      if (isCancelled()) return maxDiagramSteps;

      const errorBox = document.createElement('div');
      errorBox.className = 'md-mermaid-error';

      const header = document.createElement('div');
      header.className = 'md-mermaid-error-header';
      header.textContent = 'Mermaid syntax incomplete — showing source';

      const message = document.createElement('div');
      message.className = 'md-mermaid-error-msg';
      message.textContent =
        err instanceof Error
          ? (err.message.split('\n')[0] ?? 'Syntax error')
          : 'Syntax error';

      const fallbackPre = document.createElement('pre');
      const fallbackCode = document.createElement('code');
      fallbackCode.textContent = source;
      fallbackPre.appendChild(fallbackCode);

      errorBox.append(header, message, fallbackPre);
      preEl.replaceWith(errorBox);
    } finally {
      document.getElementById(`d${renderId}`)?.remove();
    }
  }

  return maxDiagramSteps;
}
