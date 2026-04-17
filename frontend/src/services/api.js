import axios from "axios";

const api = axios.create({
  baseURL: "",
  timeout: 0,
});

export function uploadDocument(file, onProgress) {
  const fd = new FormData();
  fd.append("file", file);
  return api.post("/upload", fd, {
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    },
  });
}

export function postQuery(body) {
  return api.post("/query", body);
}

export function listDocuments(params) {
  return api.get("/documents", { params });
}

export async function postQueryStream(body, { onDelta, onStart, onComplete, onError }) {
  const res = await fetch("/query/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let msg = res.statusText;
    try {
      const j = await res.json();
      if (j.error) msg = j.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error("No response body");

  const dec = new TextDecoder();
  let buf = "";
  let accumulated = "";
  let completeFired = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).replace(/\r$/, "");
      buf = buf.slice(idx + 1);
      if (!line.startsWith("data:")) continue;
      const raw = line.slice(5).trimStart();
      let json;
      try {
        json = JSON.parse(raw);
      } catch {
        continue;
      }
      if (json.type === "start" && onStart) onStart(json);
      if (json.type === "delta" && onDelta) {
        const c = json.content ?? "";
        accumulated += c;
        onDelta(c);
      }
      if (json.type === "complete" && onComplete) {
        onComplete(json.content ?? accumulated);
        completeFired = true;
      }
      if (json.type === "error" && onError) onError(json.error);
    }
  }

  if (!completeFired && onComplete && accumulated) {
    onComplete(accumulated);
  }
}
