import { listRemoteDocuments, getDocMeta } from "../services/pageindexService.js";

/**
 * GET /documents — proxy PageIndex list (bonus: show remote index state).
 */
export async function listDocuments(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const offset = Number(req.query.offset) || 0;
    const data = await listRemoteDocuments({ limit, offset });
    return res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /documents/:id/metadata
 */
export async function documentMetadata(req, res, next) {
  try {
    const meta = await getDocMeta(req.params.id);
    return res.json({ ok: true, ...meta });
  } catch (err) {
    next(err);
  }
}
