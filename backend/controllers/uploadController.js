import { ingestDocument } from "../services/pageindexService.js";

/**
 * POST /upload
 * Multipart field name: "file"
 */
export async function uploadDocument(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "No file uploaded",
        detail: "Send multipart/form-data with field name \"file\".",
      });
    }

    const { buffer, originalname, mimetype } = req.file;

    const result = await ingestDocument(buffer, originalname, mimetype);

    return res.status(201).json({
      ok: true,
      doc_id: result.doc_id,
      status: result.status,
      retrieval_ready: result.retrieval_ready,
      filename: originalname,
    });
  } catch (err) {
    next(err);
  }
}
