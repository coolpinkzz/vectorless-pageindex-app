import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "pageindex-demo-chat";

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { activeDocId: null, docLabel: "", messages: [] };
    }
    const p = JSON.parse(raw);
    return {
      activeDocId: p.activeDocId ?? null,
      docLabel: p.docLabel ?? "",
      messages: Array.isArray(p.messages) ? p.messages : [],
    };
  } catch {
    return { activeDocId: null, docLabel: "", messages: [] };
  }
}

export function useChatSession() {
  const initial = loadInitial();
  const [activeDocId, setActiveDocId] = useState(initial.activeDocId);
  const [docLabel, setDocLabel] = useState(initial.docLabel);
  const [messages, setMessages] = useState(initial.messages);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ activeDocId, docLabel, messages })
      );
    } catch {
      /* quota */
    }
  }, [activeDocId, docLabel, messages]);

  const resetChat = useCallback(() => {
    setMessages([]);
  }, []);

  const clearSession = useCallback(() => {
    setActiveDocId(null);
    setDocLabel("");
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return {
    activeDocId,
    setActiveDocId,
    docLabel,
    setDocLabel,
    messages,
    setMessages,
    resetChat,
    clearSession,
  };
}
