# DevBoard

**DevBoard** is a local-first interactive HTML & Markdown presentation canvas with live pen annotation tools, built for technical walkthroughs, live demos, and screen recordings.

Everything runs client-side in the browser—no backend or account required.

---

## Features

- **Multi-Format Presentation Stages**
  - **HTML Decks (`.html`, `.htm`)** — Load interactive HTML slides or demos via upload or drag-and-drop. Automatically bridges internal slide changes so each slide keeps its own independent annotation layer.
  - **Markdown Docs & Slides (`.md`, `.markdown`)** — Rendered with `marked`, syntax-highlighted via `highlight.js`, and sanitized with `DOMPurify`. Switch between scrollable document mode and `---`-delimited **Slide Mode** (`S`).
  - **Blank Whiteboards** — Spin up clean whiteboard pages (`+ Blank`) on the fly for architecture sketches and explanations.
  - **Built-in Samples** — Try out sample Markdown and interactive HTML decks directly from the Welcome stage.
- **Live Canvas Annotation**
  - **Drawing Tools** — Red, Blue, and Dark Navy pens, Yellow Highlighter, Eraser, and a glowing **Fading Laser Pointer**.
  - **Geometric Shapes** — Drag to draw **Arrows** (hold `Shift` to snap to 45°) and **Highlight Boxes** (hold `Shift` for squares).
  - **Brush Sizes** — Switch between `S`, `M`, and `L` stroke widths.
  - **Per-Slide Undo / Redo** — Independent stroke and redo history per page and per slide.
- **Presenter Viewport Controls**
  - **Zoom & Pan** — Zoom from `50%` to `250%` (`+` / `-` or `Ctrl`/`Cmd` + scroll), reset with `0`, and hold `Space` + drag to pan when zoomed in.
  - **Fullstage & Fullscreen** — Toggle window chrome (`F`) or enter browser fullscreen (`REC FULL`) for clean recording.
- **Design System Showcase**
  - Explore the UI primitives and tokens at [`/design-system`](http://localhost:3000/design-system).

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router + Turbopack) & [React 19](https://react.dev/)
- **Language:** [TypeScript 5.8](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Markdown & Security:** `marked`, `highlight.js`, `dompurify`
- **Typography:** Inter, Noto Sans Myanmar, JetBrains Mono (via `next/font/google`)

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **pnpm** (recommended; `pnpm-lock.yaml` is committed)

### Installation & Development

```bash
# Install dependencies
pnpm install

# Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command          | Description                                   |
| :--------------- | :-------------------------------------------- |
| `pnpm dev`       | Start the Next.js development server          |
| `pnpm build`     | Create an optimized production build          |
| `pnpm start`     | Serve the production build                    |
| `pnpm lint`      | Run ESLint across the project                 |
| `pnpm typecheck` | Run TypeScript type checking (`tsc --noEmit`) |

---

## Keyboard Shortcuts

### Annotation Tools

| Shortcut                             | Action                                           |
| :----------------------------------- | :----------------------------------------------- |
| `D`                                  | Toggle Pen Mode                                  |
| `1` / `2` / `3`                      | Red / Blue / Dark Navy Pen                       |
| `4`                                  | Yellow Highlighter                               |
| `L`                                  | Fading Laser Pointer                             |
| `A`                                  | Arrow tool (hold `Shift` to snap 45°)            |
| `R`                                  | Highlight Box tool (hold `Shift` for square)     |
| `E`                                  | Eraser                                           |
| `[` / `]`                            | Decrease / Increase brush size (`S` / `M` / `L`) |
| `Z` / `Ctrl+Z` / `Cmd+Z`             | Undo last stroke                                 |
| `Y` / `Ctrl+Shift+Z` / `Cmd+Shift+Z` | Redo stroke                                      |
| `C`                                  | Clear annotations on the current slide           |

### Navigation & Viewport

| Shortcut                                       | Action                                                |
| :--------------------------------------------- | :---------------------------------------------------- |
| `←` / `→`                                      | Previous / Next slide (or page if no internal slides) |
| `Shift+←` / `Shift+→` or `PageUp` / `PageDown` | Previous / Next page                                  |
| `F`                                            | Toggle Fullstage mode (HTML & Markdown pages)         |
| `S`                                            | Toggle Markdown Slide Mode                            |
| `+` / `-` (or `Ctrl`/`Cmd` + Scroll)           | Zoom in / out (`50%` – `250%`)                        |
| `0`                                            | Reset zoom to `100%`                                  |
| `Space` + Drag                                 | Pan canvas while zoomed in                            |

---

## Project Structure

```text
devboard/
├── app/
│   ├── globals.css                      # Design tokens & Tailwind v4 theme
│   ├── layout.tsx                       # Root layout & Google Fonts
│   └── (root)/(routes)/
│       ├── page.tsx                     # Main DevBoard Studio entry
│       ├── design-system/page.tsx       # Component & token showcase
│       ├── _components/                 # Studio shell, stages, toolbar, draw overlay
│       ├── _hooks/                      # Custom hooks (toast notifications)
│       └── _lib/                        # Types, drawing engine, Markdown sanitizer, samples
├── components/ui/                       # Reusable UI primitives (Button, Badge, WindowFrame, etc.)
├── lib/cn.ts                            # Tailwind class merge helper
├── implementation_plan.md               # Phased feature roadmap
├── next.config.ts
└── package.json
```

---
