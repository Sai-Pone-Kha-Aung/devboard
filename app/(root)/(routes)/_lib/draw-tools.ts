import type {
  BrushSize,
  DrawColorKey,
  DrawToolConfig,
  LaserPoint,
  Stroke,
  StrokePoint,
} from './types';

export const DRAW_TOOLS: Record<DrawColorKey | 'eraser', DrawToolConfig> = {
  red: { color: '#EF4444', width: 3.5, composite: 'source-over', cap: 'round' },
  blue: { color: '#2563EB', width: 3.5, composite: 'source-over', cap: 'round' },
  navy: { color: '#0F172A', width: 3.5, composite: 'source-over', cap: 'round' },
  highlighter: {
    color: 'rgba(250, 204, 21, 0.42)',
    width: 20,
    composite: 'source-over',
    cap: 'round',
  },
  eraser: {
    color: '#000000',
    width: 22,
    composite: 'destination-out',
    cap: 'round',
  },
};

export const BRUSH_SIZE_ORDER: readonly BrushSize[] = ['sm', 'md', 'lg'];

const BRUSH_SIZE_MULTIPLIER: Record<BrushSize, number> = {
  sm: 0.7,
  md: 1,
  lg: 1.65,
};

export const LASER_TTL_MS = 900;

export function getBrushWidth(
  toolKey: DrawColorKey | 'eraser',
  brushSize: BrushSize,
): number {
  const base = DRAW_TOOLS[toolKey].width;
  return Number((base * BRUSH_SIZE_MULTIPLIER[brushSize]).toFixed(1));
}

export function snapArrowEnd(
  start: StrokePoint,
  end: StrokePoint,
): StrokePoint {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return end;
  const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  return {
    x: start.x + Math.cos(angle) * dist,
    y: start.y + Math.sin(angle) * dist,
  };
}

export function snapRectEnd(
  start: StrokePoint,
  end: StrokePoint,
): StrokePoint {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const side = Math.max(Math.abs(dx), Math.abs(dy));
  return {
    x: start.x + Math.sign(dx || 1) * side,
    y: start.y + Math.sign(dy || 1) * side,
  };
}

export function drawSingleStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  isDark = false,
): void {
  const resolveColor = (toolKey: DrawColorKey | 'eraser'): string => {
    if (isDark && toolKey === 'navy') return '#E2E8F0';
    return DRAW_TOOLS[toolKey].color;
  };

  if (stroke.kind === 'freehand') {
    const firstPoint = stroke.points[0];
    if (!firstPoint) return;

    const tool = DRAW_TOOLS[stroke.toolKey];
    ctx.save();
    ctx.globalCompositeOperation = tool.composite;
    ctx.strokeStyle = resolveColor(stroke.toolKey);
    ctx.lineWidth = stroke.width;
    ctx.lineCap = tool.cap;
    ctx.lineJoin = 'round';

    ctx.beginPath();
    const pts = stroke.points;

    if (pts.length === 1) {
      ctx.moveTo(firstPoint.x, firstPoint.y);
      ctx.lineTo(firstPoint.x + 0.1, firstPoint.y + 0.1);
    } else {
      ctx.moveTo(firstPoint.x, firstPoint.y);
      for (let i = 1; i < pts.length - 1; i++) {
        const current = pts[i];
        const next = pts[i + 1];
        if (!current || !next) continue;
        const midX = (current.x + next.x) / 2;
        const midY = (current.y + next.y) / 2;
        ctx.quadraticCurveTo(current.x, current.y, midX, midY);
      }
      const last = pts[pts.length - 1];
      if (last) {
        ctx.lineTo(last.x, last.y);
      }
    }

    ctx.stroke();
    ctx.restore();
    return;
  }

  const tool = DRAW_TOOLS[stroke.colorKey];
  ctx.save();
  ctx.globalCompositeOperation = tool.composite;
  ctx.strokeStyle = resolveColor(stroke.colorKey);
  ctx.lineWidth = stroke.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.kind === 'rect') {
    const x = Math.min(stroke.start.x, stroke.end.x);
    const y = Math.min(stroke.start.y, stroke.end.y);
    const w = Math.abs(stroke.end.x - stroke.start.x);
    const h = Math.abs(stroke.end.y - stroke.start.y);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
    return;
  }

  // Arrow stroke
  const { start, end } = stroke;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);

  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);

  if (length > 2) {
    const angle = Math.atan2(dy, dx);
    const headLen = Math.min(Math.max(12, stroke.width * 3.5), length * 0.45);
    const spread = Math.PI / 6;

    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle - spread),
      end.y - headLen * Math.sin(angle - spread),
    );
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle + spread),
      end.y - headLen * Math.sin(angle + spread),
    );
  }

  ctx.stroke();
  ctx.restore();
}

export function drawLaserTrail(
  ctx: CanvasRenderingContext2D,
  trail: readonly LaserPoint[],
  now: number,
): void {
  if (trail.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 1; i < trail.length; i++) {
    const prev = trail[i - 1];
    const curr = trail[i];
    if (!prev || !curr) continue;

    const age = now - curr.timestamp;
    if (age >= LASER_TTL_MS) continue;

    const life = 1 - age / LASER_TTL_MS;
    ctx.strokeStyle = `rgba(239, 68, 68, ${(life * 0.9).toFixed(3)})`;
    ctx.shadowColor = 'rgba(239, 68, 68, 0.85)';
    ctx.shadowBlur = 12 * life;
    ctx.lineWidth = Math.max(1.5, 5.5 * life);

    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(curr.x, curr.y);
    ctx.stroke();
  }

  const tip = trail[trail.length - 1];
  if (tip) {
    const tipAge = now - tip.timestamp;
    if (tipAge < LASER_TTL_MS) {
      const life = 1 - tipAge / LASER_TTL_MS;
      ctx.fillStyle = `rgba(255, 255, 255, ${life.toFixed(3)})`;
      ctx.shadowColor = 'rgba(239, 68, 68, 0.95)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 4 * life, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
