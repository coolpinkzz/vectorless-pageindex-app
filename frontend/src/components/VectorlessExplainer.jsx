export function VectorlessExplainer() {
  return (
    <section className="rounded-xl border border-slate-700/80 bg-slate-900/50 p-5 text-left text-slate-300 shadow-sm">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-violet-300">
        What is vectorless RAG?
      </h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
        <li>
          <span className="text-slate-100">Classic RAG</span> often embeds small
          chunks of text into a vector database so similarity search can retrieve
          passages. That means chunking strategy, re-indexing costs, and another
          datastore to operate.
        </li>
        <li>
          <span className="text-slate-100">PageIndex (via pageindex-node-sdk)</span>{" "}
          builds a structured, tree-like index over your document and lets the
          model reason over that structure—no embedding step and no vector DB.
        </li>
        <li>
          For many long documents, that can be{" "}
          <span className="text-slate-100">simpler to run</span> (fewer moving
          parts) and{" "}
          <span className="text-slate-100">faster to get a working demo</span>,
          because you ship files to the API and query with chat completions rather
          than maintaining vectors yourself.
        </li>
      </ul>
      <p className="mt-3 text-xs text-slate-500">
        This UI calls your Express backend, which uses{" "}
        <code className="rounded bg-slate-800 px-1 py-0.5 text-slate-300">
          PageIndexClient
        </code>{" "}
        for upload (<code className="text-slate-400">submitDocument</code>), wait
        for indexing (<code className="text-slate-400">getTree</code>), and Q&A (
        <code className="text-slate-400">chatCompletions</code> / stream).
      </p>
    </section>
  );
}
