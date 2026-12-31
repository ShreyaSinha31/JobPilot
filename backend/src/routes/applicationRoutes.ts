import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  createApplication,
  deleteApplication,
  getApplicationById,
  listApplications,
  updateApplication,
  updateApplicationStatus,
} from "../controllers/applicationController.js";

const router = Router();
router.use(requireAuth);

router.get("/", listApplications);
router.post("/", createApplication);
router.get("/:id", getApplicationById);
router.patch("/:id", updateApplication);
router.patch("/:id/status", updateApplicationStatus);
router.delete("/:id", deleteApplication);

export default router;
