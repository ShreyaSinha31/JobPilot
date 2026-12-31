import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  createInterview,
  deleteInterview,
  listInterviews,
  updateInterview,
} from "../controllers/interviewController.js";

const router = Router();
router.use(requireAuth);

router.get("/", listInterviews);
router.post("/", createInterview);
router.patch("/:id", updateInterview);
router.delete("/:id", deleteInterview);

export default router;
