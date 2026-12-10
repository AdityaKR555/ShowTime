const express = require("express");
const router = express.Router();
const { getPublicEvent } = require("../controllers/publicEventController");
const { createRegistration } = require("../controllers/registrationController");
const { uploadAttendeeFile } = require("../controllers/attendeeUploadController");
const registrationLimiter = require("../middleware/rateLimitMiddleware");
const attendeeUpload = require("../middleware/attendeeUploadMiddleware");

const uploadOneFile = (req, res, next) => {
  attendeeUpload.single("file")(req, res, (error) => {
    if (error) return res.status(400).json({ success: false, message: error.message });
    return next();
  });
};

router.get("/:slug", getPublicEvent);
router.post("/:slug/register", registrationLimiter, createRegistration);
// Same limiter as registration: stops people from flooding storage.
router.post("/:slug/upload", registrationLimiter, uploadOneFile, uploadAttendeeFile);

module.exports = router;
