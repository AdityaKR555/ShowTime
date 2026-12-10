const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getRegistration,
  cancelRegistration,
  checkInRegistration,
} = require("../controllers/registrationController");
const { listParticipants, exportParticipants } = require("../controllers/participantController");

router.use(protect);
router.get("/participants", listParticipants);
router.get("/participants/export", exportParticipants);
router.get("/code/:code", getRegistration);
router.post("/check-in", checkInRegistration);
router.patch("/:id/cancel", cancelRegistration);

module.exports = router;
