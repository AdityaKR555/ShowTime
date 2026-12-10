const express = require("express");
const router = express.Router();

const { signup, verifyOtp, resendOtp, login, getMe, updateProfile } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const authLimiter = require("../middleware/authRateLimitMiddleware");

router.post("/signup", authLimiter, signup);
router.post("/verify-otp", authLimiter, verifyOtp);
router.post("/resend-otp", authLimiter, resendOtp);
router.post("/login", authLimiter, login);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

module.exports = router;
