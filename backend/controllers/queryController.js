import { runQuery, streamQuery } from "../services/pageindexService.js";
import {
  sanitizeAssistantContent,
  sanitizeAssistantContentStreaming,
} from "../utils/sanitizeAssistantContent.js";

function normalizeMessages(body) {
  const { message, messages, doc_id } = body;
  if (!doc_id || typeof doc_id !== "string") {
    const err = new Error('Request body must include a string "doc_id".');
    err.statusCode = 400;
    throw err;
  }

  /** Prefer full thread in `messages`; optional `message` appends one user turn (legacy). */
  let thread = [];
  if (Array.isArray(messages) && messages.length > 0) {
    thread = messages
      .filter((m) => m && (m.role === "user" || m.role === "assistant"))
      .map((m) => ({ role: m.role, content: String(m.content ?? "") }));
  }
  if (typeof message === "string" && message.trim()) {
    thread.push({ role: "user", content: message.trim() });
  }
  if (thread.length === 0) {
    const err = new Error(
      'Provide a non-empty "messages" array and/or "message" string.'
    );
    err.statusCode = 400;
    throw err;
  }

  return { doc_id, messages: thread };
}

/**
 * POST /query — JSON { doc_id, message?, messages?, enable_citations? }
 */
export async function queryDocument(req, res, next) {
  try {
    const { doc_id, messages } = normalizeMessages(req.body);
    const enable_citations = req.body.enable_citations !== false;

    const chat = await runQuery({ doc_id, messages, enable_citations });
    const rawContent = chat.choices?.[0]?.message?.content ?? "";
    const content = sanitizeAssistantContent(rawContent);

    return res.json({
      ok: true,
      doc_id,
      content,
      raw: chat,
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
}

/**
 * POST /query/stream — same body as /query; response is SSE of text deltas.
 */
export async function queryDocumentStream(req, res, next) {
  let normalized;
  try {
    normalized = normalizeMessages(req.body);
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    throw err;
  }

  const enable_citations = req.body.enable_citations !== false;

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const send = (obj) => {
    res.write(`data: ${JSON.stringify(obj)}\n\n`);
  };

  try {
    send({ type: "start", doc_id: normalized.doc_id });
    let full = "";
    let lastVisible = "";
    for await (const evt of streamQuery({
      doc_id: normalized.doc_id,
      messages: normalized.messages,
      enable_citations,
    })) {
      if (evt.type === "data") {
        const delta = evt.data?.choices?.[0]?.delta?.content ?? "";
        if (delta) {
          full += delta;
          const visible = sanitizeAssistantContentStreaming(full);
          if (visible.length < lastVisible.length) {
            lastVisible = "";
          }
          const out = visible.slice(lastVisible.length);
          lastVisible = visible;
          if (out) {
            send({ type: "delta", content: out });
          }
        }
      } else if (evt.type === "done") {
        send({
          type: "complete",
          content: sanitizeAssistantContent(full),
        });
        break;
      }
    }
    res.end();
  } catch (err) {
    send({ type: "error", error: err.message || String(err) });
    res.end();
  }
}
