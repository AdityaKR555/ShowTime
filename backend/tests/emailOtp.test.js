const test = require("node:test");
const assert = require("node:assert/strict");
const { generateOtp, hashOtp, isOtpMatch } = require("../utils/emailOtp");

test("generated OTP is a six digit string", () => {
  const otp = generateOtp();
  assert.match(otp, /^\d{6}$/);
});

test("OTP hash verifies only the correct code", () => {
  const hash = hashOtp("123456", "test-secret");
  assert.equal(isOtpMatch("123456", hash, "test-secret"), true);
  assert.equal(isOtpMatch("654321", hash, "test-secret"), false);
  assert.equal(isOtpMatch("123456", hash, "another-secret"), false);
});
