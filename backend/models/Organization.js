
const mongoose = require("mongoose");

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    logo: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },
    // Defaults to true so existing accounts created before OTP support keep working.
    // New signups explicitly set this to false until their email is verified.
    emailVerified: { type: Boolean, default: true },
    // Platform admin can deactivate an organization; deactivated accounts cannot log in.
    isActive: { type: Boolean, default: true },
    emailOtpHash: { type: String, select: false },
    emailOtpExpiresAt: { type: Date, select: false },
    emailOtpLastSentAt: { type: Date, select: false },
    emailOtpAttempts: { type: Number, default: 0, select: false },
    emailOtpResendCount: { type: Number, default: 0, select: false },
    emailOtpResendWindowStart: { type: Date, select: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Organization", organizationSchema);
