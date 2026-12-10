const Organization = require("../models/Organization");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sendEmail } = require("../services/emailService");
const { generateOtp, hashOtp, isOtpMatch } = require("../utils/emailOtp");

const OTP_EXPIRY_MINUTES = Number(process.env.OTP_EXPIRY_MINUTES || 10);
const OTP_RESEND_COOLDOWN_SECONDS = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60);
const OTP_MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS || 5);
const OTP_MAX_RESENDS_PER_HOUR = Number(process.env.OTP_MAX_RESENDS_PER_HOUR || 5);

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicOrganization = (organization) => ({
  id: organization._id,
  name: organization.name,
  email: organization.email,
  phone: organization.phone,
  logo: organization.logo,
  description: organization.description,
  emailVerified: organization.emailVerified !== false,
});

// Empty is fine; otherwise it must be an http(s) URL.
const isOptionalUrl = (value) => {
  if (value === undefined || value === null || value === "") return true;
  if (typeof value !== "string" || value.length > 500) return false;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const otpExpiry = () => new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

const sendVerificationOtp = async (organization, otp) => sendEmail({
  to: organization.email,
  subject: "Verify your Showtime account",
  html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto"><h2>Verify your email</h2><p>Use this one-time password to verify your Showtime organization account:</p><p style="font-size:30px;font-weight:bold;letter-spacing:8px">${otp}</p><p>This code expires in ${OTP_EXPIRY_MINUTES} minutes. Do not share it with anyone.</p><p>If you did not create this account, you can ignore this email.</p></div>`,
});

const signup = async (req, res) => {
  let organization = null;
  try {
    const { name, email, phone, password, description, logo } = req.body;
    if (![name, email, phone, password].every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ success: false, message: "Name, email, phone and password are required." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ success: false, message: "Enter a valid email address." });
    }
    if (password.length < 8 || password.length > 100) {
      return res.status(400).json({ success: false, message: "Password must be 8–100 characters." });
    }
    if (name.trim().length > 100 || phone.trim().length > 25) {
      return res.status(400).json({ success: false, message: "Organization name or phone number is too long." });
    }

    if (!isOptionalUrl(logo)) {
      return res.status(400).json({ success: false, message: "Logo must be a valid http(s) image URL." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await Organization.findOne({ email: normalizedEmail });
    if (existing) {
      if (existing.emailVerified === false) {
        return res.status(409).json({
          success: false,
          requiresEmailVerification: true,
          message: "This email already has a pending account. Please verify it or request a new OTP.",
        });
      }
      return res.status(409).json({ success: false, message: "Email already registered." });
    }

    const otp = generateOtp();
    organization = await Organization.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      password: await bcrypt.hash(password, 12),
      description: String(description || "").trim().slice(0, 1000),
      logo: String(logo || "").trim(),
      emailVerified: false,
      emailOtpHash: hashOtp(otp),
      emailOtpExpiresAt: otpExpiry(),
      emailOtpLastSentAt: new Date(),
      emailOtpAttempts: 0,
      emailOtpResendCount: 1,
      emailOtpResendWindowStart: new Date(),
    });

    const sent = await sendVerificationOtp(organization, otp);
    if (!sent) {
      await Organization.deleteOne({ _id: organization._id });
      return res.status(503).json({
        success: false,
        message: "Email service is not configured. Set SMTP credentials before creating an account.",
      });
    }

    return res.status(201).json({
      success: true,
      requiresEmailVerification: true,
      message: `A verification OTP has been sent to ${normalizedEmail}. It expires in ${OTP_EXPIRY_MINUTES} minutes.`,
      email: normalizedEmail,
    });
  } catch (error) {
    if (organization?._id) await Organization.deleteOne({ _id: organization._id }).catch(() => {});
    return res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message: error.code === 11000 ? "Email already registered." : "Unable to create organization.",
    });
  }
};

const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (typeof email !== "string" || typeof otp !== "string" || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: "A valid email and 6-digit OTP are required." });
    }

    const organization = await Organization.findOne({ email: email.toLowerCase().trim() })
      .select("+emailOtpHash +emailOtpExpiresAt +emailOtpAttempts");
    if (!organization) return res.status(404).json({ success: false, message: "Account not found. Please sign up again." });
    if (organization.emailVerified !== false) {
      return res.status(400).json({ success: false, message: "This email is already verified. Please log in." });
    }
    if (!organization.emailOtpHash || !organization.emailOtpExpiresAt || organization.emailOtpExpiresAt <= new Date()) {
      return res.status(400).json({ success: false, message: "OTP has expired. Please request a new one." });
    }
    if (organization.emailOtpAttempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ success: false, message: "Too many incorrect attempts. Please request a new OTP." });
    }

    if (!isOtpMatch(otp, organization.emailOtpHash)) {
      organization.emailOtpAttempts += 1;
      await organization.save();
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - organization.emailOtpAttempts);
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${remaining} attempt(s) remaining.`,
      });
    }

    organization.emailVerified = true;
    organization.emailOtpHash = undefined;
    organization.emailOtpExpiresAt = undefined;
    organization.emailOtpLastSentAt = undefined;
    organization.emailOtpAttempts = 0;
    organization.emailOtpResendCount = 0;
    organization.emailOtpResendWindowStart = undefined;
    await organization.save();

    return res.json({
      success: true,
      message: "Email verified successfully.",
      token: generateToken(organization._id),
      organization: publicOrganization(organization),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to verify email." });
  }
};

const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ success: false, message: "Enter a valid email address." });
    }

    const organization = await Organization.findOne({ email: email.toLowerCase().trim() })
      .select("+emailOtpHash +emailOtpExpiresAt +emailOtpLastSentAt +emailOtpAttempts +emailOtpResendCount +emailOtpResendWindowStart");
    if (!organization) return res.status(404).json({ success: false, message: "No account found for this email." });
    if (organization.emailVerified !== false) {
      return res.status(400).json({ success: false, message: "This email is already verified. Please log in." });
    }

    const now = new Date();
    if (organization.emailOtpLastSentAt) {
      const secondsSinceLastSend = (now - organization.emailOtpLastSentAt) / 1000;
      if (secondsSinceLastSend < OTP_RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLastSend);
        return res.status(429).json({ success: false, message: `Please wait ${wait} seconds before requesting another OTP.` });
      }
    }

    const windowIsOld = !organization.emailOtpResendWindowStart ||
      now - organization.emailOtpResendWindowStart >= 60 * 60 * 1000;
    const resendCount = windowIsOld ? 0 : (organization.emailOtpResendCount || 0);
    if (resendCount >= OTP_MAX_RESENDS_PER_HOUR) {
      return res.status(429).json({ success: false, message: "OTP resend limit reached. Try again after one hour." });
    }

    const otp = generateOtp();
    const sent = await sendVerificationOtp(organization, otp);
    if (!sent) {
      return res.status(503).json({ success: false, message: "Email service is not configured. Please contact the administrator." });
    }

    organization.emailOtpHash = hashOtp(otp);
    organization.emailOtpExpiresAt = otpExpiry();
    organization.emailOtpLastSentAt = now;
    organization.emailOtpAttempts = 0;
    organization.emailOtpResendCount = resendCount + 1;
    if (windowIsOld) organization.emailOtpResendWindowStart = now;
    await organization.save();

    return res.json({ success: true, message: `A new OTP has been sent to ${organization.email}.` });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to resend OTP." });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const organization = await Organization.findOne({ email: email.toLowerCase().trim() }).select("+password");
    if (!organization || !(await bcrypt.compare(password, organization.password))) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }
    if (organization.emailVerified === false) {
      return res.status(403).json({
        success: false,
        requiresEmailVerification: true,
        message: "Please verify your email before logging in.",
      });
    }
    if (organization.isActive === false) {
      return res.status(403).json({ success: false, message: "This account has been deactivated. Please contact support." });
    }

    return res.json({
      success: true,
      message: "Login successful.",
      token: generateToken(organization._id),
      organization: publicOrganization(organization),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to login." });
  }
};

const getMe = async (req, res) => res.json({
  success: true,
  organization: publicOrganization(req.organization),
});

// PUT /api/auth/profile - edit own organization profile
const updateProfile = async (req, res) => {
  try {
    const { name, phone, description, logo } = req.body;
    const organization = req.organization;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
        return res.status(400).json({ success: false, message: "Organization name must be 1-100 characters." });
      }
      organization.name = name.trim();
    }
    if (phone !== undefined) {
      if (typeof phone !== "string" || !phone.trim() || phone.trim().length > 25) {
        return res.status(400).json({ success: false, message: "Enter a valid phone number." });
      }
      organization.phone = phone.trim();
    }
    if (description !== undefined) {
      if (typeof description !== "string" || description.length > 1000) {
        return res.status(400).json({ success: false, message: "Description must be under 1000 characters." });
      }
      organization.description = description.trim();
    }
    if (logo !== undefined) {
      if (!isOptionalUrl(logo)) {
        return res.status(400).json({ success: false, message: "Logo must be a valid http(s) image URL." });
      }
      organization.logo = String(logo || "").trim();
    }

    await organization.save();
    return res.json({ success: true, message: "Profile updated.", organization: publicOrganization(organization) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to update profile." });
  }
};

module.exports = { signup, verifyOtp, resendOtp, login, getMe, updateProfile };
