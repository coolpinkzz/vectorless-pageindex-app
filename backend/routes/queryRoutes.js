import { Router } from "express";
import { queryDocument, queryDocumentStream } from "../controllers/queryController.js";

const router = Router();

router.post("/", queryDocument);
router.post("/stream", queryDocumentStream);

export default router;
