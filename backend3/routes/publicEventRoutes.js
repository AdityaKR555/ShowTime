const express = require("express");
const router = express.Router();
const { getPublicEvent } = require("../controllers/publicEventController");
const { createRegistration } = require("../controllers/registrationController");
const registrationLimiter = require("../middleware/rateLimitMiddleware");

router.get("/:slug", getPublicEvent);
router.post("/:slug/register", registrationLimiter, createRegistration);

module.exports = router;
