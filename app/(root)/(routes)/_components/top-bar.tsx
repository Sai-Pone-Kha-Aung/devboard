'use client';

import Image from 'next/image';
import { useEffect, useState, type ReactElement } from 'react';
import { Badge, Button, Divider, ThemeToggle } from '@/components/ui';
import { cn } from '@/lib/cn';
import type {
  BrushSize,
  DrawColorKey,
  DrawToolKey,
  PageTypeBadge,
} from '../_lib/types';

interface TopBarProps {
  readonly title: string;
  readonly badge: PageTypeBadge;
  readonly currentIndex: number;
  readonly totalPages: number;
  readonly penMode: boolean;
  readonly currentToolKey: DrawToolKey;
  readonly activeColorKey: DrawColorKey;
  readonly brushSize: BrushSize;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly drawerOpen: boolean;
  readonly overviewOpen: boolean;
  readonly onUploadClick: () => void;
  readonly onAddBlank: () => void;
  readonly onExportDeck: () => void;
  readonly onExportPng: () => void;
  readonly onResetWorkspace: () => void;
  readonly onToggleDrawer: () => void;
  readonly onToggleOverview: () => void;
  readonly onTogglePen: () => void;
  readonly onSelectTool: (tool: DrawToolKey) => void;
  readonly onCycleBrushSize: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onClear: () => void;
}

const BRUSH_LABEL: Record<BrushSize, string> = {
  sm: 'S',
  md: 'M',
  lg: 'L',
};

export function TopBar({
  title,
  badge,
  currentIndex,
  totalPages,
  penMode,
  currentToolKey,
  activeColorKey,
  brushSize,
  canUndo,
  canRedo,
  drawerOpen,
  overviewOpen,
  onUploadClick,
  onAddBlank,
  onExportDeck,
  onExportPng,
  onResetWorkspace,
  onToggleDrawer,
  onToggleOverview,
  onTogglePen,
  onSelectTool,
  onCycleBrushSize,
  onUndo,
  onRedo,
  onClear,
}: TopBarProps): ReactElement {
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!confirmReset) return;
    const timer = window.setTimeout(() => setConfirmReset(false), 3000);
    return () => window.clearTimeout(timer);
  }, [confirmReset]);

  const handleResetClick = (): void => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    onResetWorkspace();
  };

  const isColorSelected = (color: DrawColorKey): boolean =>
    currentToolKey === color ||
    ((currentToolKey === 'arrow' || currentToolKey === 'rect') &&
      activeColorKey === color);

  return (
    <header className="z-50 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-canvas px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="devboard-logo-wrap shrink-0">
          <Image
            src="/devboard%20logo%20-%201.svg"
            alt="DevBoard"
            width={256}
            height={256}
            priority
            className="h-9 w-auto shrink-0 select-none"
          />
        </div>
        <Divider className="hidden h-5 bg-line-subtle sm:inline-block" />
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-semibold text-ink md:text-base">
            {title}
          </span>
          <Badge variant="neutral" className="hidden sm:inline-flex">
            {badge}
          </Badge>
        </div>

        <Divider className="mx-1 hidden h-5 bg-line-subtle md:inline-block" />

        <div className="flex shrink-0 items-center gap-1.5">
          <Button variant="primary" size="sm" mono onClick={onUploadClick}>
            <span>+</span>
            <span className="hidden sm:inline">Upload</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            mono
            onClick={onAddBlank}
            title="Add Blank Whiteboard Page"
          >
            <span>+</span>
            <span className="hidden sm:inline">Blank</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={onExportDeck}
            title="Export Deck (.devboard.json)"
            aria-label="Export Deck"
          >
            <span className="hidden lg:inline">Export</span>
            <span className="lg:hidden">↓</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            mono
            onClick={onExportPng}
            title="Export Annotated Board as PNG"
            aria-label="Export Annotated Board as PNG"
          >
            <span>PNG</span>
          </Button>
          <Button
            variant={confirmReset ? 'danger' : 'ghost'}
            size="sm"
            mono
            onClick={handleResetClick}
            title={
              confirmReset
                ? 'Click again to clear workspace and saved session'
                : 'Reset Workspace'
            }
            aria-label={confirmReset ? 'Confirm Reset Workspace' : 'Reset Workspace'}
            className={cn(confirmReset && 'text-danger')}
          >
            <span>{confirmReset ? 'Confirm?' : 'Reset'}</span>
          </Button>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div
          className="flex items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1"
          title="D: Pen | 1-4: Color | L: Laser | A: Arrow | R: Box | [/]: Size | E: Eraser | Z: Undo | Y: Redo | C: Clear"
          role="toolbar"
          aria-label="Pen Drawing Tools"
        >
          <Button
            variant={penMode ? 'active' : 'ghost'}
            size="sm"
            mono
            onClick={onTogglePen}
            aria-pressed={penMode}
            className={cn(!penMode && 'text-ink')}
          >
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                penMode ? 'bg-accent' : 'bg-line',
              )}
            />
            <span>PEN</span>
            <span className="hidden text-[10px] text-ink-muted lg:inline">
              (D)
            </span>
          </Button>

          <Divider className="mx-0.5" />

          <button
            type="button"
            onClick={() => onSelectTool('red')}
            title="Red Pen (1)"
            aria-label="Red Pen"
            aria-pressed={isColorSelected('red')}
            className={cn(
              'h-5 w-5 cursor-pointer rounded-full bg-pen-red transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              isColorSelected('red')
                ? 'border-2 border-ink'
                : 'border border-line',
            )}
          />
          <button
            type="button"
            onClick={() => onSelectTool('blue')}
            title="Blue Pen (2)"
            aria-label="Blue Pen"
            aria-pressed={isColorSelected('blue')}
            className={cn(
              'h-5 w-5 cursor-pointer rounded-full bg-pen-blue transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              isColorSelected('blue')
                ? 'border-2 border-ink'
                : 'border border-line',
            )}
          />
          <button
            type="button"
            onClick={() => onSelectTool('navy')}
            title="Dark Navy Pen (3)"
            aria-label="Dark Navy Pen"
            aria-pressed={isColorSelected('navy')}
            className={cn(
              'h-5 w-5 cursor-pointer rounded-full bg-pen-navy transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              isColorSelected('navy')
                ? 'border-2 border-ink'
                : 'border border-line',
            )}
          />
          <button
            type="button"
            onClick={() => onSelectTool('highlighter')}
            title="Yellow Highlighter (4)"
            aria-label="Yellow Highlighter"
            aria-pressed={isColorSelected('highlighter')}
            className={cn(
              'flex h-5 w-5 cursor-pointer items-center justify-center rounded bg-pen-highlighter font-mono text-[9px] font-bold text-slate-900 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              isColorSelected('highlighter')
                ? 'border-2 border-ink'
                : 'border border-line',
            )}
          >
            H
          </button>

          <Divider className="mx-0.5" />

          <Button
            variant={currentToolKey === 'laser' ? 'active' : 'ghost'}
            size="xs"
            mono
            onClick={() => onSelectTool('laser')}
            title="Fading Laser Pointer (L)"
            aria-label="Laser Pointer"
            aria-pressed={currentToolKey === 'laser'}
            className="font-normal"
          >
            L
          </Button>
          <Button
            variant={currentToolKey === 'arrow' ? 'active' : 'ghost'}
            size="xs"
            mono
            onClick={() => onSelectTool('arrow')}
            title="Arrow Tool (A) — Hold Shift to snap 45°"
            aria-label="Arrow Tool"
            aria-pressed={currentToolKey === 'arrow'}
            className="font-normal"
          >
            ↗
          </Button>
          <Button
            variant={currentToolKey === 'rect' ? 'active' : 'ghost'}
            size="xs"
            mono
            onClick={() => onSelectTool('rect')}
            title="Highlight Box (R) — Hold Shift for square"
            aria-label="Rectangle Tool"
            aria-pressed={currentToolKey === 'rect'}
            className="font-normal"
          >
            □
          </Button>
          <Button
            variant="ghost"
            size="xs"
            mono
            onClick={onCycleBrushSize}
            title={`Brush Width: ${BRUSH_LABEL[brushSize]} (Shortcuts: [ / ])`}
            aria-label="Cycle Brush Width"
            className="min-w-6 justify-center font-semibold text-ink"
          >
            {BRUSH_LABEL[brushSize]}
          </Button>

          <Divider className="mx-0.5" />

          <Button
            variant={currentToolKey === 'eraser' ? 'active' : 'ghost'}
            size="xs"
            mono
            onClick={() => onSelectTool('eraser')}
            title="Eraser (E)"
            aria-label="Eraser"
            aria-pressed={currentToolKey === 'eraser'}
            className="font-normal"
          >
            E
          </Button>
          <Button
            variant="ghost"
            size="xs"
            mono
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Z / Ctrl+Z)"
            aria-label="Undo Stroke"
            className="font-normal"
          >
            Z
          </Button>
          <Button
            variant="ghost"
            size="xs"
            mono
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Y / Ctrl+Shift+Z)"
            aria-label="Redo Stroke"
            className="font-normal"
          >
            Y
          </Button>
          <Button
            variant="danger"
            size="xs"
            mono
            onClick={onClear}
            title="Clear All (C)"
            aria-label="Clear Page Drawings"
            className="font-normal text-danger"
          >
            C
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant={drawerOpen ? 'active' : 'ghost'}
            size="sm"
            mono
            onClick={onToggleDrawer}
            title="Page Manager Drawer (P)"
            aria-label="Open Page Manager"
            aria-pressed={drawerOpen}
            className="px-2 text-xs text-ink"
          >
            {currentIndex + 1} / {totalPages}
          </Button>
          <Button
            variant={overviewOpen ? 'active' : 'ghost'}
            size="sm"
            mono
            onClick={onToggleOverview}
            title="Visual Overview Grid (O)"
            aria-label="Open Visual Overview Grid"
            aria-pressed={overviewOpen}
            className="px-2 text-xs"
          >
            ⊞
          </Button>
          <ThemeToggle compact className="px-2 text-xs" />
        </div>
      </div>
    </header>
  );
}
