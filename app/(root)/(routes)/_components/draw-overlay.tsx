'use client';

import {
  useCallback,
  useEffect,
  useRef,
  type PointerEvent,
  type ReactElement,
  type RefObject,
} from 'react';
import { cn } from '@/lib/cn';
import { useTheme } from '@/lib/theme';
import {
  drawLaserTrail,
  drawSingleStroke,
  getBrushWidth,
  LASER_TTL_MS,
  snapArrowEnd,
  snapRectEnd,
} from '../_lib/draw-tools';
import type {
  BrushSize,
  DrawColorKey,
  DrawToolKey,
  LaserPoint,
  Stroke,
  StrokePoint,
} from '../_lib/types';

interface DrawOverlayProps {
  readonly penMode: boolean;
  readonly currentToolKey: DrawToolKey;
  readonly activeColorKey: DrawColorKey;
  readonly brushSize: BrushSize;
  readonly zoom: number;
  readonly pan: StrokePoint;
  readonly strokes: readonly Stroke[];
  readonly stageRef: RefObject<HTMLElement | null>;
  readonly scrollContainerRef: RefObject<HTMLDivElement | null>;
  readonly scrollTargetKey: string;
  readonly onCommitStroke: (stroke: Stroke) => void;
  readonly onZoomStep: (delta: number) => void;
}

export function DrawOverlay({
  penMode,
  currentToolKey,
  activeColorKey,
  brushSize,
  zoom,
  pan,
  strokes,
  stageRef,
  scrollContainerRef,
  scrollTargetKey,
  onCommitStroke,
  onZoomStep,
}: DrawOverlayProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = useTheme();
  const isDark = theme === 'dark';
  const isDrawingRef = useRef(false);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const strokesRef = useRef<readonly Stroke[]>(strokes);
  const laserTrailRef = useRef<LaserPoint[]>([]);
  const laserRafRef = useRef<number | null>(null);

  const getStageCenter = useCallback((): StrokePoint => {
    const stage = stageRef.current;
    if (!stage) {
      return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    }
    const rect = stage.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }, [stageRef]);

  const redrawCanvas = useCallback((): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    const scroller = scrollContainerRef.current;
    const center = getStageCenter();
    ctx.save();
    if (scroller) {
      const rect = scroller.getBoundingClientRect();
      ctx.beginPath();
      ctx.rect(0, rect.top, window.innerWidth, rect.height);
      ctx.clip();
    }

    if (zoom !== 1 || pan.x !== 0 || pan.y !== 0) {
      ctx.translate(center.x + pan.x, center.y + pan.y);
      ctx.scale(zoom, zoom);
      ctx.translate(-center.x, -center.y);
    }

    if (scroller) {
      ctx.translate(-scroller.scrollLeft, -scroller.scrollTop);
    }

    for (const stroke of strokesRef.current) {
      drawSingleStroke(ctx, stroke, isDark);
    }
    if (activeStrokeRef.current) {
      drawSingleStroke(ctx, activeStrokeRef.current, isDark);
    }

    const now = performance.now();
    if (laserTrailRef.current.length > 0) {
      laserTrailRef.current = laserTrailRef.current.filter(
        (pt) => now - pt.timestamp < LASER_TTL_MS,
      );
      drawLaserTrail(ctx, laserTrailRef.current, now);
    }

    ctx.restore();
  }, [getStageCenter, isDark, pan.x, pan.y, scrollContainerRef, zoom]);

  const redrawCanvasRef = useRef<() => void>(() => {});

  useEffect(() => {
    redrawCanvasRef.current = redrawCanvas;
  }, [redrawCanvas]);

  const scheduleLaserLoop = useCallback((): void => {
    if (laserRafRef.current !== null) return;

    const tick = (): void => {
      laserRafRef.current = null;
      redrawCanvasRef.current();
      if (laserTrailRef.current.length > 0) {
        laserRafRef.current = window.requestAnimationFrame(tick);
      }
    };

    laserRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const resizeCanvas = useCallback((): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redrawCanvasRef.current();
  }, []);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => {
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [resizeCanvas]);

  useEffect(() => {
    return () => {
      if (laserRafRef.current !== null) {
        window.cancelAnimationFrame(laserRafRef.current);
        laserRafRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    isDrawingRef.current = false;
    activeStrokeRef.current = null;
    laserTrailRef.current = [];
    strokesRef.current = strokes;
    redrawCanvas();
  }, [strokes, scrollTargetKey, redrawCanvas]);

  useEffect(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller) return;

    const handleScroll = (): void => {
      redrawCanvas();
    };

    scroller.addEventListener('scroll', handleScroll, { passive: true });
    redrawCanvas();
    return () => {
      scroller.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerRef, scrollTargetKey, redrawCanvas]);

  const toCanvasPoint = (clientX: number, clientY: number): StrokePoint => {
    const center = getStageCenter();
    const worldX = center.x + (clientX - center.x - pan.x) / zoom;
    const worldY = center.y + (clientY - center.y - pan.y) / zoom;

    const scroller = scrollContainerRef.current;
    if (!scroller) {
      return { x: worldX, y: worldY };
    }
    return {
      x: worldX + scroller.scrollLeft,
      y: worldY + scroller.scrollTop,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>): void => {
    if (!penMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    isDrawingRef.current = true;
    canvas.setPointerCapture(e.pointerId);
    const point = toCanvasPoint(e.clientX, e.clientY);

    if (currentToolKey === 'laser') {
      laserTrailRef.current = [{ ...point, timestamp: performance.now() }];
      redrawCanvas();
      scheduleLaserLoop();
      return;
    }

    if (currentToolKey === 'arrow') {
      activeStrokeRef.current = {
        kind: 'arrow',
        colorKey: activeColorKey,
        width: getBrushWidth(activeColorKey, brushSize),
        start: point,
        end: point,
      };
      redrawCanvas();
      return;
    }

    if (currentToolKey === 'rect') {
      activeStrokeRef.current = {
        kind: 'rect',
        colorKey: activeColorKey,
        width: getBrushWidth(activeColorKey, brushSize),
        start: point,
        end: point,
      };
      redrawCanvas();
      return;
    }

    activeStrokeRef.current = {
      kind: 'freehand',
      toolKey: currentToolKey,
      width: getBrushWidth(currentToolKey, brushSize),
      points: [point],
    };
    redrawCanvas();
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>): void => {
    if (!isDrawingRef.current) return;
    const point = toCanvasPoint(e.clientX, e.clientY);

    if (currentToolKey === 'laser') {
      laserTrailRef.current.push({ ...point, timestamp: performance.now() });
      redrawCanvas();
      scheduleLaserLoop();
      return;
    }

    const active = activeStrokeRef.current;
    if (!active) return;

    if (active.kind === 'freehand') {
      const last = active.points[active.points.length - 1];
      if (last && Math.hypot(point.x - last.x, point.y - last.y) < 1.5) {
        return;
      }
      active.points.push(point);
    } else if (active.kind === 'arrow') {
      const snappedEnd = e.shiftKey ? snapArrowEnd(active.start, point) : point;
      activeStrokeRef.current = { ...active, end: snappedEnd };
    } else {
      const snappedEnd = e.shiftKey ? snapRectEnd(active.start, point) : point;
      activeStrokeRef.current = { ...active, end: snappedEnd };
    }

    redrawCanvas();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleWheel = (e: globalThis.WheelEvent): void => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        onZoomStep(e.deltaY < 0 ? 1 : -1);
        return;
      }
      if (!penMode) return;
      const scroller = scrollContainerRef.current;
      if (!scroller) return;

      const multiplier =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? scroller.clientHeight : 1;
      scroller.scrollTop += (e.deltaY * multiplier) / zoom;
      scroller.scrollLeft += (e.deltaX * multiplier) / zoom;
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', handleWheel);
    };
  }, [onZoomStep, penMode, scrollContainerRef, zoom]);

  const finishStroke = (e: PointerEvent<HTMLCanvasElement>): void => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }

    if (currentToolKey === 'laser') {
      scheduleLaserLoop();
      return;
    }

    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;

    if (completed) {
      if (
        (completed.kind === 'arrow' || completed.kind === 'rect') &&
        Math.hypot(
          completed.end.x - completed.start.x,
          completed.end.y - completed.start.y,
        ) < 3
      ) {
        redrawCanvas();
        return;
      }
      onCommitStroke(completed);
    }
  };

  return (
    <>
      <div
        id="draw-indicator-ring"
        aria-hidden="true"
        className={cn(
          'pointer-events-none fixed inset-0 z-39 border-3 transition-colors duration-200',
          penMode ? 'border-blue-600/55' : 'border-transparent',
        )}
      />
      <canvas
        ref={canvasRef}
        id="draw-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={cn(
          'fixed inset-0 z-40 h-screen w-screen touch-none',
          !penMode && 'pointer-events-none',
          penMode && currentToolKey !== 'eraser' && 'pointer-events-auto cursor-crosshair',
          penMode && currentToolKey === 'eraser' && 'pointer-events-auto cursor-cell',
        )}
      />
    </>
  );
}
