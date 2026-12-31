# FinSight AI

**The analyst that reads every format at once.**

FinSight AI is a full-stack, multimodal, multi-agent financial analysis platform. Upload an earnings PDF, a spreadsheet, and a chart screenshot together — a team of specialised AI agents reads each one, cross-references them, and returns a single grounded financial report.

🔗 **Live app:** https://finsight-ai-59hl.onrender.com
🔗 **Backend API:** https://finsight-ai-1-bpt6.onrender.com

![FinSight AI landing page with the agent-pipeline hero visual and a sample report preview](docs/landing.png)

*The redesigned landing page*

> **Note:** The frontend and backend run on free hosting tiers. If the app has been idle, the first request may take ~30–60 seconds while the servers wake up. Large PDFs can take 1–3 minutes to analyse (Groq free-tier rate limits).

---

## What it does

Financial data arrives in many formats — narrative PDFs, spreadsheets full of numbers, and charts as images. Most tools handle one format at a time. FinSight AI reads all of them at once:

1. **Upload** any mix of PDF, CSV, Excel, or chart image (PNG/JPG).
2. A **multi-agent pipeline** routes each file to the right specialist agent.
3. The agents' findings are **cross-referenced** by a synthesis agent that flags agreements and conflicts across sources.
4. A single, grounded **markdown report** is returned — executive summary, key findings, tables, and analytical commentary.
5. Every analysis is **saved to the user's private history** for later review.

---

## Preview

### Light & dark theme

| ![Sign-up page in light mode](docs/light-mode.png) | ![Sign-up page in dark mode](docs/dark-mode.png) |
|:---:|:---:|
| *Light mode* | *Dark mode* |

### Live agent pipeline

![Agent pipeline running, with the Document agent active](docs/pipeline.png)

*Live multi-agent pipeline*

### Analysis report

![Generated report with an executive summary, key findings table, and commentary](docs/report.png)

*Generated analysis report*

---

## Architecture

FinSight AI is split into three independently deployed services:

```
User (browser)
       │
       ▼
┌──────────────────────┐        ┌───────────────────────────┐
│   FRONTEND (Render)   │        │     BACKEND (Render)       │
│   Next.js 16          │ ─────▶ │   FastAPI + LangGraph      │
│   Auth UI, upload,    │  files │   4-agent pipeline         │
│   report + history    │ ◀───── │   Groq + Gemini            │
└──────────┬───────────┘ report └───────────────────────────┘
│
▼
┌──────────────────────┐
│  DATABASE (Supabase)  │
│  Auth + Postgres      │
│  Saved analyses (RLS) │
└──────────────────────┘
```

- **Frontend (Render)** — the user-facing Next.js app: a public landing page (`/landing`), login/signup, drag-and-drop upload, the live agent-pipeline loading animation, and the rendered report + history pages.
- **Backend (Render)** — the AI engine: a FastAPI service that parses files and runs the LangGraph multi-agent pipeline (Groq for text, Gemini for vision).
- **Database (Supabase)** — email authentication and a Postgres database storing each user's saved analyses, secured with Row Level Security so users only ever see their own data.

---

## The multi-agent pipeline

The backend orchestrates four specialised agents with LangGraph. Each file type is routed to the agent best suited to it, and a final agent synthesises everything:

| Agent | Model | Handles |
|-------|-------|---------|
| **Document Agent** | Groq (gpt-oss-120b) | PDF earnings reports, narrative text |
| **Data Agent** | Groq (gpt-oss-120b) | CSV / Excel spreadsheets, numeric tables |
| **Vision Agent** | Gemini (2.5-flash) | Chart & graph images (multimodal) |
| **Synthesis Agent** | Groq (gpt-oss-120b) | Cross-references all sources into one report |

The Document and Data agents use **map-reduce chunking** so they can handle documents of any size within the model's token limits, with retry/back-off handling for rate limits. The orchestrator only runs the agents relevant to the uploaded files, and a guardrail requires at least one valid input.

---

## Tech stack

**Frontend**
- Next.js 16 (App Router, JavaScript)
- Tailwind CSS v4
- react-markdown + remark-gfm (report rendering)
- Supabase JS client (@supabase/ssr)

**Backend**
- Python 3.13, FastAPI, Uvicorn
- LangGraph (multi-agent orchestration)
- Groq (openai/gpt-oss-120b) — text agents
- Google Gemini (gemini-2.5-flash) — vision agent
- pdfplumber, pandas, openpyxl (file parsing)

**Database & Auth**
- Supabase (Postgres + Auth)
- Row Level Security for per-user data isolation

**Deployment**
- Frontend → Render
- Backend → Render
- Database → Supabase (Mumbai region)

---

## Features

- 🧠 **Multimodal** — reads PDFs, spreadsheets, and chart images in a single request.
- 🤝 **Multi-agent** — specialised agents per format, cross-referenced by a synthesis agent that flags conflicts between sources.
- 📊 **Grounded reports** — structured markdown with executive summaries, financial tables, and commentary.
- 🔐 **Authentication** — email sign-up / login with protected routes.
- 🗂️ **Saved history** — every analysis is stored privately per user (RLS-secured) and can be re-opened or deleted.
- 🌗 **Light & dark theme** — switch themes from any page; the choice persists across visits, defaults to the OS preference, and loads without a flash.
- 🚀 **Redesigned landing page** — a public page at `/landing` with a near-black background, indigo and cyan accents, a live agent-pipeline hero visual, and a sample report preview.
- 📖 **Readable reports** — proper bullets and numbered lists, clean tables, and clear typography.
- ✨ **Polished UI** — one consistent design across the landing, login, sign-up, app, and history pages, with a live agent-pipeline loading animation that visualises the real backend architecture.

---

## Local setup

The repo is a monorepo with backend/ and frontend/ folders.

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Create backend/.env:

```
GROQ_API_KEY=your_groq_key
GEMINI_API_KEY=your_gemini_key
```

Run it:

```bash
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
```

Create frontend/.env.local:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Run it:

```bash
npm run dev
```

You'll also need a Supabase project with an analyses table and Row Level Security policies.

---

## Known limitations & future improvements

- **Analysis speed** — large PDFs take 1–3 minutes, mainly due to Groq free-tier rate limits and sequential agent execution. Future work: run independent agents in parallel, cache parsed files, and move to a paid Groq tier.
- **Cold starts** — free hosting tiers spin down when idle, so the first request after inactivity is slow. A paid tier keeps the services always-on.
- **Email confirmation** — disabled for demo convenience; would be enabled for a production deployment.

---

## Why I built it

FinSight AI is a portfolio project built to demonstrate an end-to-end, production-shaped AI system: multi-agent orchestration, multimodal input, a real authentication and persistence layer, and a polished, deployed full-stack app — not just a model wrapper.
