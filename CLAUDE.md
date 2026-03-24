# CLAUDE.md - FabricMind

## Projet
FabricMind est un agent RAG (Retrieval-Augmented Generation) pour la documentation Microsoft Fabric.
Les utilisateurs posent des questions et obtiennent des reponses citees depuis les docs officielles.

- **Demo live** : https://fabricmind.vercel.app
- **Repo** : https://github.com/azobenio/fabricmind

## Stack technique
- **API** : FastAPI (Python) — deploye sur Render
- **Frontend** : Next.js 14 (React, TypeScript) — deploye sur Vercel
- **Vector DB** : Supabase (pgvector) — 258 docs, 9 categories
- **Embeddings** : OpenAI `text-embedding-3-small`
- **Re-ranking** : Cohere `rerank-english-v3.0`
- **LLM** : GPT-4o

## Architecture
```
Fabric Docs (250+ pages) -> scraping + chunking -> embeddings -> Supabase pgvector
User Question -> Embedding -> Vector Search -> Re-rank (Cohere) -> GPT-4o -> Cited Answer
```

## Structure
- `api/` : Backend FastAPI (routes, services, models)
- `frontend/` : Next.js 14 (app, components, lib)
- `ingestion/` : Pipeline data (scraper, chunker, embedder)
- `supabase/` : Schema SQL + fonctions RPC

## Commandes
- `uvicorn api.main:app --reload` — lancer l'API (localhost:8000)
- `cd frontend && npm run dev` — lancer le frontend (localhost:3000)
- `python -m ingestion.run_ingestion` — ingestion des docs Fabric
- `docker-compose up --build` — lancement complet via Docker

## Variables d'environnement requises
- `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`
- `OPENAI_API_KEY`, `COHERE_API_KEY`
- `ALLOWED_ORIGINS` (API)
- `NEXT_PUBLIC_API_URL` (frontend -> URL Render)

## Endpoints API
- `POST /chat` — question RAG avec sources
- `GET /categories` — categories de docs
- `GET /sessions` — historique conversations
- `GET /sessions/:id/messages` — messages d'une session
- `DELETE /sessions/:id` — supprimer une session
- `POST /feedback` — feedback utilisateur
- `GET /health` — health check
