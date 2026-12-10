
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createEvent,
  getMyEvents,
  getEventById,
  updateEvent,
  updateEventStatus,
  deleteEvent,
  getEventStats,
} = require("../controllers/eventController");

router.use(protect);

router.post("/", createEvent);
router.get("/", getMyEvents);
router.get("/:id/stats", getEventStats);
router.get("/:id", getEventById);
router.put("/:id", updateEvent);
router.patch("/:id/status", updateEventStatus);
router.delete("/:id", deleteEvent);

module.exports = router;
