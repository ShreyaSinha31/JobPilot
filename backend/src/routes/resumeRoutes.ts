import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";
import { MAX_RESUME_SIZE_BYTES } from "../services/storageService.js";
import {
  deleteResume,
  downloadResume,
  listResumes,
  updateResume,
  uploadResume,
} from "../controllers/resumeController.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_SIZE_BYTES,
    files: 1,
  },
});

const router = Router();
router.use(requireAuth);

router.get("/", listResumes);
router.post("/", upload.single("file"), uploadResume);
router.patch("/:id", updateResume);
router.get("/:id/download", downloadResume);
router.delete("/:id", deleteResume);

export default router;
