import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimit.js";
import { aiStatus, executeAiTask } from "../controllers/aiController.js";

const router = Router();
router.use(requireAuth);

router.get("/status", aiStatus);
router.post("/assist", aiLimiter, executeAiTask);

export default router;
