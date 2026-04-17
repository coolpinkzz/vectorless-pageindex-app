import { Router } from "express";
import { documentMetadata, listDocuments } from "../controllers/documentController.js";

const router = Router();

router.get("/", listDocuments);
router.get("/:id/metadata", documentMetadata);

export default router;
