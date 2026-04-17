/**
 * pageindex-node-sdk integration layer.
 *
 * PageIndex is a "vectorless" RAG system: it builds a tree-structured index over
 * documents and uses agentic reasoning instead of embedding chunks into a vector DB.
 *
 * This service wraps PageIndexClient:
 * - submitDocument  → POST /doc/ (multipart)
 * - getTree         → poll until status === "completed"
 * - chatCompletions → POST /chat/completions
 * - chatCompletionsStream → SSE stream for token-by-token output
 */
import { PageIndexClient } from "pageindex-node-sdk";

let _client;

function getClient() {
  const apiKey = process.env.PAGEINDEX_API_KEY;
  if (!apiKey) {
    throw new Error(
      "PAGEINDEX_API_KEY is not set. Copy .env.example to .env and add your key from https://dash.pageindex.ai/"
    );
  }
  if (!_client) {
    _client = new PageIndexClient({
      apiKey,
      baseUrl: process.env.PAGEINDEX_BASE_URL,
    });
  }
  return _client;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const POLL_MS = 1500;
const MAX_POLLS = 120; // ~3 minutes

const ALLOWED_MIME = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

/**
 * Upload a file buffer as a Blob and wait until the tree index is ready for chat.
 * See SDK README: poll getTree until status is "completed".
 */
export async function ingestDocument(buffer, originalName, mimeType) {
  if (!ALLOWED_MIME.has(mimeType)) {
    throw new Error(
      `Unsupported file type: ${mimeType}. Use PDF, TXT, or DOCX.`
    );
  }

  const client = getClient();
  const blob = new Blob([buffer], { type: mimeType });

  const { doc_id } = await client.submitDocument({
    file: blob,
    filename: originalName,
  });

  let last;
  for (let i = 0; i < MAX_POLLS; i++) {
    last = await client.getTree(doc_id);
    if (last.status === "completed") {
      return {
        doc_id,
        status: last.status,
        retrieval_ready: last.retrieval_ready,
      };
    }
    if (last.status === "failed" || last.status === "error") {
      throw new Error(
        `Document processing failed (status: ${last.status}).`
      );
    }
    await sleep(POLL_MS);
  }

  throw new Error(
    "Indexing timed out. The document may still complete in the background—try listing documents or querying later."
  );
}

/**
 * Non-streaming chat against one or more indexed documents.
 * Messages follow OpenAI-style { role, content }.
 */
export async function runQuery({ doc_id, messages, enable_citations = true }) {
  const client = getClient();
  return client.chatCompletions({
    doc_id,
    messages,
    enable_citations,
  });
}

/**
 * Async generator yielding SSE-style streaming deltas from PageIndex.
 * Caller pipes to HTTP response (see queryController).
 */
export async function* streamQuery({ doc_id, messages, enable_citations = true }) {
  const client = getClient();
  for await (const evt of client.chatCompletionsStream({
    doc_id,
    messages,
    enable_citations,
  })) {
    yield evt;
  }
}

export async function listRemoteDocuments(opts = {}) {
  const client = getClient();
  return client.listDocuments(opts);
}

export async function getDocMeta(docId) {
  const client = getClient();
  return client.getDocumentMetadata(docId);
}

export { getClient };
