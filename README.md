# Vectorless RAG demo (PageIndex + Express + React)

This repository is a small, production-style demo of **vectorless RAG** using the npm package [`pageindex-node-sdk`](https://www.npmjs.com/package/pageindex-node-sdk): a Node.js client for the [PageIndex](https://docs.pageindex.ai/) API. Documents are uploaded from the UI, indexed remotely (tree structure, no local vector database), and queried through a chat-style interface.

## Prerequisites

- **Node.js 18+**
- A **PageIndex API key** from [https://dash.pageindex.ai/](https://dash.pageindex.ai/)

## Setup

### 1. Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` and set `PAGEINDEX_API_KEY` to your key.

```bash
npm install
npm run dev
```

The API listens on **http://localhost:3001** by default.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The Vite dev server proxies `/upload`, `/query`, `/documents`, and `/health` to the backend.

### 3. Production build (frontend)

```bash
cd frontend
npm run build
npm run preview   # optional: serve the built app
```

Point `preview` or your static host at the backend URL (or configure the same proxy in your reverse proxy).

## REST API (backend)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/upload` | Multipart field `file` (PDF, TXT, DOCX) — uploads and **waits** until PageIndex reports indexing complete (`getTree`) |
| `POST` | `/query` | JSON `{ "doc_id", "messages": [{ "role", "content" }], "enable_citations": true }` — non-streaming chat |
| `POST` | `/query/stream` | Same body — **SSE** stream (for `chatCompletionsStream`) |
| `GET` | `/documents` | Lists documents from PageIndex (`listDocuments`) |
| `GET` | `/documents/:id/metadata` | Document metadata (`getDocumentMetadata`) |

## How the SDK is used

- **`PageIndexClient`** is created in `backend/services/pageindexService.js` with `PAGEINDEX_API_KEY`.
- **Ingest:** `submitDocument` (file as `Blob`) → poll **`getTree`** until `status === "completed"`.
- **Query:** `chatCompletions` or `chatCompletionsStream` with `doc_id` and chat `messages`.

## Example usage (curl)

Replace `your.pdf` and `DOC_ID` with real values after upload.

```bash
# Upload (requires backend running with a valid API key)
curl -s -X POST http://localhost:3001/upload -F "file=@./your.pdf"

# Query
curl -s -X POST http://localhost:3001/query \
  -H "Content-Type: application/json" \
  -d '{"doc_id":"DOC_ID","messages":[{"role":"user","content":"What is this document about?"}]}'
```

## Notes

- **Supported uploads in this demo:** PDF, TXT, DOCX (validated in the backend). PageIndex’s examples often highlight **PDF**; if a format is rejected by the remote API, the UI will show the error message from the PageIndex API.
- **Persistence:** Chat history and the selected `doc_id` are stored in **localStorage** in the browser for convenience.

## Project layout

```
backend/
  controllers/   # upload, query, documents
  routes/        # Express routes
  services/      # pageindex-node-sdk integration
  server.js
frontend/
  components/    # upload panel, chat, explainer, document list
  pages/         # HomePage
  hooks/         # chat session (localStorage), document list
  services/      # API helpers (including streaming)
```

## License

MIT (demo code). The `pageindex-node-sdk` package has its own [license](https://www.npmjs.com/package/pageindex-node-sdk).
