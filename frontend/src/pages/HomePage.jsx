import { useCallback, useState } from "react";
import { useChatSession } from "../hooks/useChatSession.js";
import { useDocuments } from "../hooks/useDocuments.js";
import { DocumentList } from "../components/DocumentList.jsx";
import { UploadPanel } from "../components/UploadPanel.jsx";
import { ChatInterface } from "../components/ChatInterface.jsx";
import { VectorlessExplainer } from "../components/VectorlessExplainer.jsx";

export function HomePage() {
  const {
    activeDocId,
    setActiveDocId,
    docLabel,
    setDocLabel,
    messages,
    setMessages,
    resetChat,
    clearSession,
  } = useChatSession();

  const { items, loading, error, refresh } = useDocuments();
  const [streamEnabled, setStreamEnabled] = useState(true);

  const onDocReady = useCallback(
    (id, name) => {
      setActiveDocId(id);
      setDocLabel(name || "");
      resetChat();
      refresh();
    },
    [setActiveDocId, setDocLabel, resetChat, refresh]
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <header className="border-b border-slate-800 px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="text-xs font-medium uppercase tracking-wider text-violet-400">
            pageindex-node-sdk demo
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-white sm:text-3xl">
            Vectorless RAG playground
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Upload a document, let PageIndex build a tree index (no vectors locally),
            then chat against it through the Node SDK.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-8">
        <VectorlessExplainer />

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <UploadPanel
              onDocReady={onDocReady}
            />
            <DocumentList
              items={items}
              loading={loading}
              error={error}
              onRefresh={refresh}
              activeDocId={activeDocId}
              onSelect={(id, name) => {
                setActiveDocId(id);
                setDocLabel(name || "");
                resetChat();
              }}
            />
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-700/80 bg-slate-900/30 px-4 py-3 text-sm text-slate-400">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={streamEnabled}
                  onChange={(e) => setStreamEnabled(e.target.checked)}
                  className="rounded border-slate-600"
                />
                Stream answers (SSE via{" "}
                <code className="text-xs text-violet-300">chatCompletionsStream</code>)
              </label>
              <button
                type="button"
                className="text-xs text-slate-500 underline hover:text-slate-300"
                onClick={clearSession}
              >
                Clear saved session
              </button>
            </div>
          </div>

          <ChatInterface
            docId={activeDocId}
            docLabel={docLabel}
            messages={messages}
            setMessages={setMessages}
            streamEnabled={streamEnabled}
          />
        </div>
      </main>

      <footer className="border-t border-slate-800 px-4 py-6 text-center text-xs text-slate-600 sm:px-8">
        <a
          className="text-violet-400 hover:underline"
          href="https://www.npmjs.com/package/pageindex-node-sdk"
          target="_blank"
          rel="noreferrer"
        >
          pageindex-node-sdk
        </a>
        {" · "}
        <a
          className="text-slate-500 hover:underline"
          href="https://docs.pageindex.ai/"
          target="_blank"
          rel="noreferrer"
        >
          PageIndex docs
        </a>
      </footer>
    </div>
  );
}
