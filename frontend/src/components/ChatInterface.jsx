import { useState } from "react";
import { postQuery, postQueryStream } from "../services/api.js";
import { Spinner } from "./Spinner.jsx";
import {
  sanitizeAssistantContent,
  sanitizeAssistantContentStreaming,
} from "../utils/sanitizeAssistantContent.js";

export function ChatInterface({
  docId,
  docLabel,
  messages,
  setMessages,
  streamEnabled = true,
}) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function send() {
    const text = input.trim();
    if (!text || !docId || loading) return;

    setError(null);
    setInput("");
    const userMsg = { role: "user", content: text };
    const nextThread = [...messages, userMsg];
    setMessages(nextThread);
    setLoading(true);

    const payload = {
      doc_id: docId,
      messages: nextThread,
      enable_citations: true,
    };

    try {
      if (streamEnabled) {
        let rawAssistant = "";
        setMessages([...nextThread, { role: "assistant", content: "" }]);

        await postQueryStream(payload, {
          onDelta: (chunk) => {
            rawAssistant += chunk;
            const visible =
              sanitizeAssistantContentStreaming(rawAssistant);
            setMessages((prev) => {
              const copy = [...prev];
              const last = copy[copy.length - 1];
              if (last?.role === "assistant") {
                copy[copy.length - 1] = {
                  role: "assistant",
                  content: visible,
                };
              }
              return copy;
            });
          },
          onComplete: (full) => {
            const finalText = sanitizeAssistantContent(full ?? rawAssistant);
            setMessages((prev) => {
              const copy = [...prev];
              const last = copy[copy.length - 1];
              if (last?.role === "assistant") {
                copy[copy.length - 1] = {
                  role: "assistant",
                  content: finalText,
                };
              }
              return copy;
            });
          },
          onError: (msg) => setError(msg),
        });
      } else {
        const { data } = await postQuery(payload);
        const content = sanitizeAssistantContent(data.content || "");
        setMessages([...nextThread, { role: "assistant", content }]);
      }
    } catch (e) {
      const msg = e.response?.data?.error || e.message || "Query failed";
      setError(msg);
      setMessages(nextThread);
    } finally {
      setLoading(false);
    }
  }

  const empty = !docId;

  return (
    <div className="flex min-h-[420px] flex-col rounded-xl border border-slate-700/80 bg-slate-900/40">
      <div className="border-b border-slate-700/80 px-4 py-3">
        <h2 className="text-lg font-semibold text-slate-100">Chat</h2>
        <p className="text-xs text-slate-500">
          {docId ? (
            <>
              Context:{" "}
              <span className="text-slate-300">{docLabel || "Indexed doc"}</span>{" "}
              <span className="font-mono text-violet-300/90">({docId})</span>
            </>
          ) : (
            "Upload and select a document to ask questions."
          )}
        </p>
      </div>

      <div className="max-h-[min(60vh,520px)] flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {empty && (
          <p className="rounded-lg border border-dashed border-slate-600 bg-slate-950/50 px-3 py-8 text-center text-sm text-slate-500">
            No active document. Upload a file or pick one from the list.
          </p>
        )}
        {!empty && messages.length === 0 && !loading && (
          <p className="text-sm text-slate-500">
            Ask a question about the indexed content.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-violet-600 text-white"
                  : "border border-slate-600 bg-slate-800/80 text-slate-100"
              }`}
            >
              {m.role === "assistant" &&
              loading &&
              i === messages.length - 1 &&
              !m.content ? (
                <span className="inline-flex items-center gap-2 text-slate-400">
                  <Spinner className="h-4 w-4" /> Thinking…
                </span>
              ) : (
                m.content
              )}
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="mx-4 mb-2 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-sm text-amber-100">
          {error}
        </div>
      )}

      <div className="border-t border-slate-700/80 p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            disabled={empty || loading}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={
              empty ? "Select a document first…" : "Ask something about this doc…"
            }
            className="flex-1 rounded-lg border border-slate-600 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500 disabled:opacity-50"
          />
          <button
            type="button"
            disabled={empty || loading || !input.trim()}
            onClick={send}
            className="inline-flex min-w-[5rem] items-center justify-center rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? <Spinner className="h-5 w-5" /> : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}
