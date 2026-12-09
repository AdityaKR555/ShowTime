const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { getTickets, updateTickets } = require("../controllers/ticketController");

router.use(protect);
router.get("/:id", getTickets);
router.put("/:id", updateTickets);

module.exports = router;
