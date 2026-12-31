import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import {
  createReminder,
  deleteReminder,
  getCalendarEvents,
  listReminders,
  updateReminder,
} from "../controllers/reminderController.js";

const router = Router();
router.use(requireAuth);

router.get("/calendar", getCalendarEvents);
router.get("/", listReminders);
router.post("/", createReminder);
router.patch("/:id", updateReminder);
router.delete("/:id", deleteReminder);

export default router;
