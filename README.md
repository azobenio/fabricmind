<div align="center">

# 🧠 FabricMind

**RAG-powered Q&A agent for Microsoft Fabric documentation.**
Ask questions, get cited answers from official docs.

[![Live Demo](https://img.shields.io/badge/demo-fabricmind.vercel.app-6366f1?style=for-the-badge&logo=vercel)](https://fabricmind.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)](LICENSE)

[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js_16-000?style=flat-square&logo=next.js)](https://nextjs.org)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![OpenAI](https://img.shields.io/badge/GPT--4o-412991?style=flat-square&logo=openai&logoColor=white)](https://openai.com)
[![Cohere](https://img.shields.io/badge/Cohere_Rerank-FF6F00?style=flat-square)](https://cohere.com)

</div>

---

## ✨ Features

- **Cited answers** — every response links back to official Microsoft Fabric docs
- **Category filters** — narrow queries to Data Factory, Administration, Data Engineering, etc.
- **Conversation history** — sessions persisted in Supabase
- **Re-ranking** — Cohere reranker for precision on top of vector similarity
- **PWA** — installable on mobile and desktop
- **Cold start UX** — warm-up banner + contextual loading messages
- **Responsive** — mobile-friendly sidebar toggle

## 🏗️ Architecture

```
Fabric Docs (250+ pages)
    ↓ scraping + chunking
    ↓ OpenAI text-embedding-3-small
    ↓
Supabase pgvector (258 docs, 9 categories)
    ↓
User Question → Embedding → Vector Search → Re-rank (Cohere) → LLM (Gemini, GPT-4o fallback) → Cited Answer
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Vector DB | Supabase (pgvector) |
| Embeddings | OpenAI `text-embedding-3-small` |
| Re-ranking | Cohere `rerank-english-v3.0` |
| LLM | Gemini Flash, automatic fallback to GPT-4o |
| API | FastAPI (Python) |
| Frontend | Next.js 16 (React 19, TypeScript, Tailwind CSS 4) |
| Deploy | Render (API) + Vercel (Frontend) |

## 📁 Project Structure

```
fabricmind/
├── api/                    # FastAPI backend
│   ├── main.py             # Entry point + CORS
│   ├── routes/             # chat, history, filters, feedback
│   ├── services/           # retriever, reranker, LLM
│   └── models/             # Pydantic schemas
├── frontend/               # Next.js 16 app
│   ├── app/                # Pages + layout + global styles
│   ├── components/         # ChatWindow, MessageBubble, SourceCard, etc.
│   ├── lib/                # Typed API client
│   └── public/             # Favicon, PWA icons, manifest
├── ingestion/              # Data pipeline
│   ├── scraper.py          # Crawl Microsoft Fabric docs
│   ├── chunker.py          # Split into chunks by section
│   └── embedder.py         # Generate + upsert embeddings
├── supabase/
│   └── schema.sql          # Database schema + RPC functions
├── .env.example            # Environment template
├── requirements.txt        # Python dependencies
├── Dockerfile.api          # API container
├── docker-compose.yml      # Local dev environment
└── render.yaml             # Render deployment config
```

## 🚀 Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- Supabase project ([supabase.com](https://supabase.com))
- API keys: OpenAI, Cohere

### 1. Clone & configure

```bash
git clone https://github.com/azobenio/fabricmind.git
cd fabricmind
cp .env.example .env
# Fill in your API keys
```

### 2. Database

Run `supabase/schema.sql` in your Supabase SQL Editor.

### 3. Ingest documentation

```bash
pip install -r requirements.txt
python -m ingestion.run_ingestion
```

### 4. Start the API

```bash
uvicorn api.main:app --reload
# → http://localhost:8000
# → http://localhost:8000/docs (Swagger)
```

### 5. Start the frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

## 🐳 Docker (optional)

```bash
docker-compose up --build
```

## ☁️ Deployment

### API → Render

1. Create a **Web Service** on [render.com](https://render.com)
2. Connect the GitHub repo, root directory: `/`
3. Build: `pip install -r requirements.txt`
4. Start: `uvicorn api.main:app --host 0.0.0.0 --port $PORT`
5. Add env vars: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `OPENAI_API_KEY`, `COHERE_API_KEY`, `ALLOWED_ORIGINS`

### Frontend → Vercel

1. Import repo on [vercel.com](https://vercel.com), root directory: `frontend/`
2. Add env var: `NEXT_PUBLIC_API_URL` = your Render URL
3. Deploy

## 📡 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/chat` | Send a message, get RAG response with sources |
| `GET` | `/categories` | List doc categories with counts |
| `GET` | `/sessions` | List conversation history |
| `GET` | `/sessions/:id/messages` | Get messages for a session |
| `DELETE` | `/sessions/:id` | Delete a session |
| `POST` | `/feedback` | Submit user feedback |
| `GET` | `/health` | Health check |

## 🤝 Contributing

Feedback welcome! Use the in-app **Give Feedback** button or open an issue.

## 📄 License

[MIT](LICENSE) — Jean Marie Sadio
