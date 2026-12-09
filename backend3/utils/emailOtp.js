const crypto = require("crypto");

const generateOtp = () => String(crypto.randomInt(100000, 1000000));

const hashOtp = (otp, secret = process.env.OTP_SECRET || process.env.JWT_SECRET || "showtime-otp") =>
  crypto.createHmac("sha256", secret).update(String(otp)).digest("hex");

const isOtpMatch = (otp, storedHash, secret) => {
  if (typeof otp !== "string" || typeof storedHash !== "string") return false;
  const submittedHash = hashOtp(otp, secret);
  const stored = Buffer.from(storedHash, "hex");
  const submitted = Buffer.from(submittedHash, "hex");
  return stored.length === submitted.length && crypto.timingSafeEqual(stored, submitted);
};

module.exports = { generateOtp, hashOtp, isOtpMatch };
