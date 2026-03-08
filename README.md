# FabricMind

RAG Agent for Microsoft Fabric documentation. Ask questions, get cited answers from official docs.

## Architecture

```
Fabric Docs (scraping) -> Chunking -> Embeddings (OpenAI) -> pgvector (Supabase)
                                                                    |
User Question -> Embedding -> Vector Search -> Re-rank (Cohere) -> GPT-4o -> Cited Answer
```

## Stack

| Layer | Technology |
|-------|-----------|
| Vector DB | Supabase (pgvector) |
| Embeddings | OpenAI text-embedding-3-small |
| Re-ranking | Cohere rerank-english-v3.0 |
| LLM | GPT-4o |
| API | FastAPI (Python) |
| Frontend | Next.js 14 (React) |
| Deploy | Railway (API) + Vercel (Frontend) |

## Setup

### 1. Supabase

Create a project at [supabase.com](https://supabase.com), then run `supabase/schema.sql` in the SQL Editor.

### 2. Environment

```bash
cp .env.example .env
# Fill in your API keys
```

### 3. Ingestion (index the docs)

```bash
pip install -r requirements.txt
python -m ingestion.run_ingestion
```

### 4. API

```bash
uvicorn api.main:app --reload
# Runs on http://localhost:8000
```

### 5. Frontend

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:3000
```

## Project Structure

```
fabricmind/
  ingestion/          # Scraper + chunker + embedder pipeline
    scraper.py        # Crawl Microsoft Fabric docs
    chunker.py        # Split into chunks by section
    embedder.py       # Generate embeddings + store in Supabase
    run_ingestion.py  # Orchestrator script
  api/                # FastAPI backend
    main.py           # Entry point
    routes/           # chat, history, filters endpoints
    services/         # retriever, reranker, LLM
    models/           # Pydantic schemas
  frontend/           # Next.js app
    app/              # Pages + layout
    components/       # ChatWindow, MessageBubble, etc.
    lib/              # API client
  supabase/
    schema.sql        # Database schema + RPC functions
```

## Deploy

**API (Railway):**
```bash
railway login
railway up
```

**Frontend (Vercel):**
```bash
cd frontend
vercel --prod
```

Set `NEXT_PUBLIC_API_URL` to your Railway URL in Vercel environment variables.
