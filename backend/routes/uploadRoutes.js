import { Router } from "express";
import multer from "multer";
import { uploadDocument } from "../controllers/uploadController.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB
  fileFilter: (req, file, cb) => {
    const ok =
      file.mimetype === "application/pdf" ||
      file.mimetype === "text/plain" ||
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    if (ok) return cb(null, true);
    cb(new Error("Invalid file type. Allowed: PDF, TXT, DOCX."));
  },
});

const router = Router();

router.post("/", (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        error: err.message || "Upload failed",
      });
    }
    next();
  });
}, uploadDocument);

export default router;
