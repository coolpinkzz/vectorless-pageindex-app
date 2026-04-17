import { useCallback, useState } from "react";
import { listDocuments } from "../services/api.js";

/** Bonus: list remote docs from PageIndex (GET /documents). */
export function useDocuments() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await listDocuments({ limit: 50, offset: 0 });
      setItems(data.documents ?? []);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { items, loading, error, refresh };
}
