import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  changePassword,
  deleteAccount,
  getSettings,
  updatePreferences,
  updateProfile,
} from "../controllers/settingsController.js";

const router = Router();
router.use(requireAuth);

router.get("/", getSettings);
router.patch("/profile", updateProfile);
router.post("/password", changePassword);
router.patch("/preferences", updatePreferences);
router.delete("/account", deleteAccount);

export default router;
