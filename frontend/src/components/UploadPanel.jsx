import { useRef, useState } from "react";
import { uploadDocument } from "../services/api.js";
import { Spinner } from "./Spinner.jsx";

const accept = ".pdf,.txt,.docx,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function UploadPanel({ onDocReady }) {
  const inputRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState(null);
  const [lastOk, setLastOk] = useState(null);

  const busy = phase === "uploading" || phase === "indexing";

  async function handleFile(file) {
    if (!file) return;
    setError(null);
    setLastOk(null);
    setProgress(0);
    setPhase("uploading");
    try {
      const { data } = await uploadDocument(file, (p) => setProgress(p));
      setPhase("indexing");
      // Backend polls PageIndex until the tree is ready
      setPhase("done");
      setLastOk(data);
      onDocReady?.(data.doc_id, data.filename || file.name);
    } catch (e) {
      setPhase("error");
      const msg =
        e.response?.data?.error ||
        e.response?.data?.detail ||
        e.message ||
        "Upload failed";
      setError(msg);
    }
  }

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-900/40 p-5">
      <h2 className="text-lg font-semibold text-slate-100">Upload</h2>
      <p className="mt-1 text-sm text-slate-400">
        PDF, TXT, or DOCX — sent to the API and indexed with{" "}
        <code className="rounded bg-slate-800 px-1 text-xs">submitDocument</code>.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            handleFile(f);
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy && <Spinner className="h-4 w-4 text-white" />}
          {busy ? "Working…" : "Choose file"}
        </button>
        {phase === "uploading" && (
          <span className="text-sm text-slate-400">
            Uploading… {progress}%
          </span>
        )}
        {phase === "indexing" && (
          <span className="flex items-center gap-2 text-sm text-slate-400">
            <Spinner className="h-4 w-4" />
            Indexing on PageIndex (tree build)…
          </span>
        )}
      </div>

      {phase === "uploading" && (
        <div className="mt-3 h-2 w-full overflow-hidden rounded bg-slate-800">
          <div
            className="h-full bg-violet-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-lg border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">
          {error}
        </div>
      )}

      {lastOk && phase === "done" && (
        <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-200">
          Ready:{" "}
          <span className="font-mono text-xs text-emerald-100">
            {lastOk.doc_id}
          </span>
          <span className="text-emerald-300/90">
            {" "}
            — chat is unlocked for this document.
          </span>
        </div>
      )}
    </div>
  );
}
