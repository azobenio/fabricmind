# FabricMind

RAG-powered Q&A agent for Microsoft Fabric documentation. Ask questions, get cited answers from official docs.

**Live:** [fabricmind.vercel.app](https://fabricmind.vercel.app)

## Architecture

```
Fabric Docs (250+ pages)
    ↓ scraping + chunking
    ↓ OpenAI text-embedding-3-small
    ↓
Supabase pgvector (258 docs, 9 categories)
    ↓
User Question → Embedding → Vector Search → Re-rank (Cohere) → GPT-4o → Cited Answer
```

## Stack

| Layer | Technology |
|-------|-----------|
| Vector DB | Supabase (pgvector) |
| Embeddings | OpenAI `text-embedding-3-small` |
| Re-ranking | Cohere `rerank-english-v3.0` |
| LLM | GPT-4o |
| API | FastAPI (Python) |
| Frontend | Next.js 14 (React, TypeScript) |
| Deploy | Render (API) + Vercel (Frontend) |

## Features

- **Cited answers** — every response links back to official Microsoft Fabric docs
- **Category filters** — narrow queries to Data Factory, Administration, Data Engineering, etc.
- **Conversation history** — sessions persisted in Supabase
- **Re-ranking** — Cohere reranker for precision on top of vector similarity
- **Cold start UX** — warm-up banner + contextual loading messages for Render free tier
- **Responsive** — mobile-friendly sidebar toggle

## Setup

### 1. Supabase

Create a project at [supabase.com](https://supabase.com), then run `supabase/schema.sql` in the SQL Editor.

### 2. Environment

```bash
cp .env.example .env
# Fill in: SUPABASE_URL, SUPABASE_SERVICE_KEY, OPENAI_API_KEY, COHERE_API_KEY
```

### 3. Ingestion (index the docs)

```bash
pip install -r requirements.txt
python -m ingestion.run_ingestion
```

### 4. API

```bash
uvicorn api.main:app --reload
# → http://localhost:8000
# → http://localhost:8000/docs (Swagger)
```

### 5. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:3000
```

## Project Structure

```
fabricmind/
  ingestion/          # Scraper + chunker + embedder pipeline
    scraper.py        # Crawl Microsoft Fabric docs
    chunker.py        # Split into chunks by section
    config.py         # Ingestion settings
  api/                # FastAPI backend
    main.py           # Entry point + CORS config
    routes/           # chat, history, filters endpoints
    services/         # retriever, reranker, LLM
    models/           # Pydantic schemas
  frontend/           # Next.js 14 app
    app/              # Pages + layout
    components/       # ChatWindow, MessageBubble, SourceCard, etc.
    lib/              # Typed API client
  supabase/
    schema.sql        # Database schema + RPC functions
```

## Deploy

### API (Render)

1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect the GitHub repo, set root directory to `/`
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn api.main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `OPENAI_API_KEY`, `COHERE_API_KEY`, `ALLOWED_ORIGINS`

### Frontend (Vercel)

1. Import the repo on [vercel.com](https://vercel.com), set root directory to `frontend/`
2. Add environment variable: `NEXT_PUBLIC_API_URL` = your Render URL
3. Deploy

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/chat` | Send a message, get RAG response with sources |
| `GET` | `/categories` | List doc categories with counts |
| `GET` | `/sessions` | List conversation history |
| `GET` | `/sessions/:id/messages` | Get messages for a session |
| `DELETE` | `/sessions/:id` | Delete a session |
| `GET` | `/health` | Health check |

## License

MIT
