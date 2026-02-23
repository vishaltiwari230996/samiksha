# PW Samiksha — Document Review & Proofreading Engine

AI-powered OCR and proofreading tool for educational publication houses. Extract text from scanned documents and PDFs, detect errors, and generate structured faculty-level review reports.

![Next.js](https://img.shields.io/badge/Next.js-14-black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-blue)
![Client-Side](https://img.shields.io/badge/100%25-Client%20Side-green)

## Features

- **📄 File Upload** — Drag & drop JPG, PNG, PDF with multi-page support
- **🔍 Vision OCR** — Extract text from scanned documents via OpenRouter Vision LLM
- **🧠 AI Analysis** — Faculty-level proofreading with structured error detection
- **📊 Structured Reports** — Ratings, error logs, improvement suggestions
- **🏷️ Document Metadata** — Exam category, subject, book type for contextual analysis
- **📥 Export** — Copy, download as TXT or PDF
- **🌙 Dark Mode** — Professional dark/light theme
- **🔐 Secure** — API key never leaves browser, no server-side storage

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open http://localhost:3000
```

## Usage

1. Enter your **OpenRouter API key** in the top bar
2. Select a **vision model** (Gemini 2.0 Flash recommended)
3. Go to the **Metadata** tab and set exam category, subject, and book type
4. **Upload** a PDF or image in the Upload tab
5. Click **Run Analysis**
6. View extracted text (center) and analysis results (right)
7. **Export** the report as TXT or PDF

## Get an OpenRouter API Key

1. Go to [openrouter.ai](https://openrouter.ai)
2. Sign up and add credits
3. Go to **Keys** → **Create Key**
4. Copy and paste into the app

## Deploy on Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Or connect your GitHub repo at vercel.com/new
```

The app uses `output: 'export'` in `next.config.mjs` — it deploys as a fully static site with zero configuration needed.

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 14 | App framework (static export) |
| Tailwind CSS | Styling |
| PDF.js | PDF rendering in browser |
| OpenRouter API | Vision LLM for OCR + analysis |
| jsPDF | PDF report export |

## Project Structure

```
src/
├── app/
│   ├── globals.css          # Global styles + Tailwind
│   ├── layout.js            # Root layout
│   └── page.js              # Main orchestrator
├── components/
│   ├── TopBar.jsx           # API key, model, run button
│   ├── WorkflowIndicator.jsx # Progress steps
│   ├── FileUploadPanel.jsx  # Drag & drop + thumbnails
│   ├── BookMetadataForm.jsx # Exam/subject/type metadata
│   ├── TextViewer.jsx       # Extracted text display
│   ├── AnalysisResults.jsx  # Structured report viewer
│   ├── PromptEditor.jsx     # Editable master prompt
│   └── ExportPanel.jsx      # Copy/download report
├── hooks/
│   └── useLocalStorage.js   # localStorage persistence
└── lib/
    ├── openrouter.js        # OpenRouter API integration
    ├── pdfUtils.js          # PDF.js utilities
    ├── imageUtils.js        # Image resize/compress
    └── masterPrompt.js      # Default review prompt
```

## Architecture

```
   ┌────────────┐     ┌─────────────┐     ┌──────────────┐
   │   Upload    │────▶│  Vision OCR  │────▶│   Analysis   │
   │  (Browser)  │     │ (OpenRouter) │     │ (OpenRouter)  │
   └────────────┘     └─────────────┘     └──────────────┘
        │                    │                     │
        ▼                    ▼                     ▼
   PDF.js/FileReader   Base64 → API         Structured Report
```

- **100% client-side** — No backend server
- **OpenRouter API** — Only external call (user provides key)
- **localStorage** — Persists settings locally

## License

Private — Built for PW Publication House.
