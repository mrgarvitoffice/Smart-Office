<div align="center">
  <img src="public/smart-office-icon.svg" alt="Smart Office Logo" width="72" height="72" />
  <h1>Smart Office</h1>
  <p>
    <strong>AI-Native Word, Excel &amp; PowerPoint Studio built with Next.js 15, React 19, TypeScript, Konva, TipTap &amp; HyperFormula</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-15.5-000000?style=flat-square&logo=nextdotjs" alt="Next.js 15.5" />
    <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Auth-Clerk_Core_3-6C47FF?style=flat-square&logo=clerk" alt="Clerk Core 3" />
  </p>
</div>

---

## Overview

**Smart Office** is a unified, local-first AI productivity suite that lets users create, edit, design, animate, and export **Presentations (`.pptx`)**, **Documents (`.docx`)**, and **Spreadsheets (`.xlsx` / `.csv`)** from a single prompt or full-featured editor.

Engineered with a dual responsive layout system, Smart Office delivers **dedicated mobile portrait studios** (`< 768px`) alongside a **full desktop ribbon studio workspace** (`>= 768px`), complete with **Daylight Studio** (light) and **Obsidian Velvet Glow** (dark) themes, iridescent floating ambient bubbles, customizable interface font scaling, and localization in **English**, **Hindi (`हिन्दी`)**, and **Japanese (`日本語`)**.

---

## Key Features

### Office AI ("Hey Office") Command & Voice Engine
- **Natural-Language Prompt Routing**: Describe a presentation, report, or financial model on the home dashboard and route directly into the matching studio with auto-generated structure and styling.
- **Voice Chat & Wake Command**: Built-in `Hey Office` voice modal (`/api/voice`, `/api/tts`, `/api/jarvis-talk`) for conversational drafting and hands-free edits.
- **AI Flowchart & Diagram Builder**: Generate multi-node flowcharts directly on slides or inside Word documents with mobile-friendly bottom-sheet controls.
- **Cross-App Generation**: Convert context between slides, documents, and sheets cleanly from the AI assistant panel.

### Presentations Studio (`/ppt/[id]`)
- **Canvas & Shapes (`Konva` / `react-konva`)**: Multi-element slide stage supporting rich typography, shapes, images, tables, and embedded charts (`Recharts`).
- **82 Visual Themes**: `32` curated studio deck themes plus `50` Awwwards-inspired color palettes with automatic dark/light contrast handling.
- **Animations & Present Mode**: Slide transitions, element entrance animations, slide sorter, properties inspector, and full-screen Presenter Mode.
- **Import / Export**: Import `.pptx` files and export crisp decks to `.pptx` (`pptxgenjs`) or `.pdf` (`jspdf`).

### Documents Studio (`/word/[id]`)
- **Rich Editorial Editing (`TipTap v3`)**: Multi-style headings, tables, images, alignment, font families, highlights, and writing font presets.
- **AI Proofing Suite**:
  - **Auto-Correct**: Automatic typo/casing corrections with an independent toggle.
  - **AI Inline Suggestions**: Contextual continuation suggestions accepted with `Space`, with an independent toggle.
  - **Grammar AI (`/api/grammar`)**: One-click grammar review and **Fix All** powered by AI.
- **50 Word Palettes**: Coordinated background/accent palettes for executive reports, academic covers, posters, and editorial features.
- **Import / Export**: Import `.docx` (`mammoth`) and export `.docx` (`docx`) or `.pdf` (`jspdf`).

### Spreadsheets Studio (`/excel/[id]`)
- **Live Formula Engine (`HyperFormula`)**: Supports `SUM`, `AVERAGE`, `IF`, `COUNTIF`, `PMT`, `FV`, cross-cell references, and smart AutoFill.
- **Visual Analytics**: Conditional formatting rules, heatmaps, data bars, dropdown validations, Goal Seek, and live charts.
- **Import / Export**: Open and save `.xlsx`, `.xls`, and `.csv` workbooks (`xlsx`).

### Templates, Auth & Localization
- **26 Built-In Starter Templates**: Across **School & College**, **Business**, **Finance**, and **Career & Office** categories.
- **Local-First Persistence (`IndexedDB` via `Dexie`)**: Documents autosave instantly in the browser without requiring a backend database.
- **Clerk Core 3 Authentication**: Optional sign-in, modal auth, and `<UserButton />` powered by `@clerk/nextjs` (`7.12.2`).
- **Accessibility & Localization**: Switch live between **English**, **Hindi**, and **Japanese** (`src/locales/*.json`), adjust global UI font size, and access built-in Terms & Conditions + direct feedback.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Framework** | Next.js `15.5.9` (App Router), React `19.2.3`, TypeScript `5.7` |
| **Styling & UI** | Tailwind CSS `3.4`, Radix UI primitives, `lucide-react`, CVA |
| **State & Storage** | Zustand `5`, Dexie `4` (`IndexedDB`) |
| **Editors & Engines** | `konva` / `react-konva`, `@tiptap/react` (`3.35`), `hyperformula` (`3.5`), `recharts` (`2.15`) |
| **AI Providers** | `@google/genai` (Gemini), Groq API, `@anthropic-ai/sdk` (Anthropic) |
| **Auth** | `@clerk/nextjs` (`7.12.2` / Core 3) |
| **File I/O** | `pptxgenjs`, `docx`, `mammoth`, `xlsx`, `jspdf` |

---

## Project Structure

```text
smart-office/
├── public/
│   ├── smart-office-icon.svg        # App square brand mark
│   └── smart-office-logo.svg        # Brand wordmark logo
├── src/
│   ├── app/
│   │   ├── api/                     # Backend endpoints (jarvis, grammar, voice, tts, images, import, export)
│   │   ├── excel/[id]/page.tsx      # Spreadsheet Studio route
│   │   ├── ppt/[id]/page.tsx        # Presentation Studio route
│   │   ├── word/[id]/page.tsx       # Word Studio route
│   │   ├── sign-in/[[...sign-in]]/  # Clerk sign-in route
│   │   ├── globals.css              # Themes, bubble lighting & editor styles
│   │   ├── layout.tsx               # Root layout & ClerkProvider
│   │   └── page.tsx                 # Home dashboard entry
│   ├── components/
│   │   ├── excel/                   # Desktop ExcelEditor, Grid, Ribbon & MobileExcelStudio
│   │   ├── home/                    # Desktop HomeDashboard & MobileHomeStudio
│   │   ├── jarvis/                  # JarvisCommandBar, Panel, VoiceModal & ThinkingOverlay
│   │   ├── ppt/                     # PowerPointEditor, Konva stage, PresentMode & MobilePptStudio
│   │   ├── shared/                  # AppHeader, AmbientBubbles, FlowchartDialog, AISettingsDialog, Auth
│   │   ├── ui/                      # Radix / Tailwind UI primitives (mobile bottom-sheet Dialogs)
│   │   └── word/                    # WordEditor, ProofingSuite, PalettesDialog & MobileWordStudio
│   ├── lib/
│   │   ├── excel/                   # AutoFill & HyperFormula wrapper
│   │   ├── jarvis/                  # Intent routing, AI tools & safety checks
│   │   ├── storage/db.ts            # Dexie IndexedDB schema & CRUD helpers
│   │   ├── word/proofing.ts         # Auto-correct & inline completion engine
│   │   ├── awwwards-palettes.ts     # 50 curated color schemes
│   │   ├── templates.ts             # 26 starter office templates
│   │   └── themes.ts                # Theme definitions & contrast utilities
│   ├── locales/                     # en.json, hi.json, ja.json
│   ├── middleware.ts                # Clerk Core 3 conditional middleware
│   └── store/office-store.ts        # Global Zustand state (theme, language, font scale, AI state)
├── .env.example                     # Safe environment variable template
└── package.json
```

---

## API Routes

| Route | Purpose |
| --- | --- |
| `POST /api/jarvis` | Primary AI orchestration for generating slides, docs, sheets, and edits |
| `POST /api/jarvis-talk` | Conversational voice-assistant response loop |
| `POST /api/grammar` | Word AI grammar & proofing fixes |
| `POST /api/voice` | Audio transcription for voice commands |
| `POST /api/tts` | Text-to-speech playback for Hey Office responses |
| `POST /api/images` | AI image generation & stock media search |
| `POST /api/import` | Parses uploaded `.pptx`, `.docx`, `.xlsx`, `.xls`, `.csv` files |
| `POST /api/export` | Generates downloadable `.pptx`, `.docx`, `.xlsx`, and `.pdf` outputs |

---

## Getting Started

### 1. Prerequisites
- **Node.js** `18.18+` or `20+`
- **npm** `9+`

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables (`.env.local`)

Create a `.env.local` file in the project root (`smart-office/.env.local`):

```bash
cp .env.example .env.local
```

Populate `.env.local` with your own keys (`.env.local` is ignored by `.gitignore` and must never be committed):

```env
# AI Providers
GEMINI_API_KEY=your_gemini_api_key
GEMINI_IMAGE_API_KEY=your_gemini_image_api_key
GROQ_API_KEY=your_groq_api_key
ANTHROPIC_API_KEY=your_optional_anthropic_key

# Clerk Authentication (Core 3)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Optional Stock Media & Cloud Sync
UNSPLASH_ACCESS_KEY=
PEXELS_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

### 4. Run Locally

```bash
# Development server (default port 3000)
npm run dev

# Production build & start
npm run build
npm run start

# Or run production on port 5000
npm run start -- -p 5000
```

### 5. Verification Scripts

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Feedback & Contact

Questions, feature requests, or bug reports: **mrgarvitbusiness@gmail.com**
