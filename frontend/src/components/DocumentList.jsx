import { useEffect } from "react";
import { Spinner } from "./Spinner.jsx";

export function DocumentList({
  items,
  loading,
  error,
  onRefresh,
  activeDocId,
  onSelect,
}) {
  useEffect(() => {
    onRefresh();
    // Load once on mount; parent provides stable refresh from useCallback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="rounded-xl border border-slate-700/80 bg-slate-900/40 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-slate-200">Your documents</h2>
        <button
          type="button"
          className="rounded-lg border border-slate-600 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
          onClick={onRefresh}
        >
          Refresh
        </button>
      </div>
      {loading && (
        <div className="mt-3 flex items-center gap-2 text-sm text-slate-400">
          <Spinner className="h-4 w-4" /> Loading…
        </div>
      )}
      {error && !loading && (
        <p className="mt-2 text-sm text-amber-400">
          Could not list documents: {error}
        </p>
      )}
      {!loading && !error && items.length === 0 && (
        <p className="mt-2 text-sm text-slate-500">
          No documents yet. Upload a file or refresh after indexing completes.
        </p>
      )}
      <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto">
        {items.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => onSelect(d.id, d.name)}
              className={`w-full rounded-lg px-2 py-1.5 text-left text-sm transition ${
                activeDocId === d.id
                  ? "bg-violet-600/30 text-violet-100 ring-1 ring-violet-500/50"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <span className="line-clamp-1">{d.name || d.id}</span>
              <span className="block text-xs text-slate-500">{d.status}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
