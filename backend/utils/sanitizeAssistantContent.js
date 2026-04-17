/**
 * PageIndex chat sometimes prepends internal tool/MCP payloads as JSON objects
 * before the human-readable answer. We strip those so the UI only shows prose.
 */

function endOfMatchingBrace(s, start = 0) {
  if (s[start] !== "{") return -1;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (c === "\\") {
        esc = true;
        continue;
      }
      if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') {
      inStr = true;
      continue;
    }
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function isToolPayloadObject(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return false;
  if (o.query != null && typeof o.query === "string") {
    if (/mcp|pageindex|get_page|select:/i.test(o.query)) return true;
  }
  if (o.doc_name != null && o.pages != null) return true;
  if (o.max_results != null && o.query != null) return true;
  return false;
}

function tryStripLeadingJsonObject(text) {
  const t = text.trimStart();
  if (!t.startsWith("{")) return null;
  const end = endOfMatchingBrace(t, 0);
  if (end < 0) return { kind: "incomplete" };
  const slice = t.slice(0, end + 1);
  try {
    const o = JSON.parse(slice);
    if (isToolPayloadObject(o)) {
      return { kind: "stripped", rest: t.slice(end + 1) };
    }
    return { kind: "keep", rest: t };
  } catch {
    return { kind: "incomplete" };
  }
}

/**
 * Full text (non-streaming or final).
 */
export function sanitizeAssistantContent(text) {
  if (text == null || typeof text !== "string") return text;
  let s = text;
  for (let i = 0; i < 32; i++) {
    const r = tryStripLeadingJsonObject(s);
    if (!r || r.kind === "incomplete" || r.kind === "keep") break;
    if (r.kind === "stripped") s = r.rest.trimStart();
  }
  return s;
}

/**
 * Partial stream buffer: omit text until leading tool JSON is complete and stripped;
 * hide incomplete leading `{` that might still be tool metadata.
 */
export function sanitizeAssistantContentStreaming(accumulated) {
  if (accumulated == null || typeof accumulated !== "string") return "";
  let s = accumulated;
  for (let i = 0; i < 32; i++) {
    const r = tryStripLeadingJsonObject(s);
    if (!r) break;
    if (r.kind === "incomplete") return "";
    if (r.kind === "keep") return r.rest;
    if (r.kind === "stripped") s = r.rest.trimStart();
  }
  return s;
}
