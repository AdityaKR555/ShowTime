const express = require("express");
const router = express.Router();

const authLimiter = require("../middleware/authRateLimitMiddleware");
const { adminProtect } = require("../middleware/adminAuthMiddleware");
const {
  adminLogin, getPlatformStats, listOrganizations, setOrganizationStatus, listAllEvents, setEventTakedown,
} = require("../controllers/adminController");

router.post("/login", authLimiter, adminLogin);

router.use(adminProtect);
router.get("/stats", getPlatformStats);
router.get("/organizations", listOrganizations);
router.patch("/organizations/:id/status", setOrganizationStatus);
router.get("/events", listAllEvents);
router.patch("/events/:id/takedown", setEventTakedown);

module.exports = router;
