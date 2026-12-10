const test = require("node:test");
const assert = require("node:assert/strict");

const { countPerDay } = require("../utils/timeSeries");
const { validateMedia } = require("../utils/mediaValidation");
const { validateRegistrationFields, normalizeRegistrationFields } = require("../utils/registrationFormValidation");
const { validateAnswers } = require("../utils/registrationValidation");
const { validateLandingPage } = require("../utils/landingPageValidation");

test("countPerDay fills empty days and counts only the window", () => {
  const now = new Date("2027-03-10T12:00:00Z");
  const result = countPerDay([new Date("2027-03-10T01:00:00Z"), new Date("2027-03-10T05:00:00Z"), new Date("2027-03-09T05:00:00Z"), new Date("2026-01-01")], 3, now);
  assert.deepEqual(result, [
    { date: "2027-03-08", count: 0 },
    { date: "2027-03-09", count: 1 },
    { date: "2027-03-10", count: 2 },
  ]);
});

test("validateMedia accepts urls and rejects bad ones", () => {
  assert.equal(validateMedia({}), null);
  assert.equal(validateMedia({ images: ["https://a.com/x.png"], promoVideo: "https://youtu.be/abc" }), null);
  assert.ok(validateMedia({ images: ["javascript:alert(1)"] }));
  assert.ok(validateMedia({ images: new Array(9).fill("https://a.com/x.png") }));
  assert.ok(validateMedia({ promoVideo: "not a url" }));
});

const base = [
  { label: "Full name", name: "full_name", type: "text", required: true },
  { label: "Email", name: "email", type: "email", required: true },
];

test("form rules: valid and invalid combinations", () => {
  assert.deepEqual(validateRegistrationFields([...base, { label: "Bio", name: "bio", type: "textarea", minLength: 5, maxLength: 50 }]), []);
  assert.deepEqual(validateRegistrationFields([...base, { label: "Age", name: "age", type: "number", min: 18, max: 99 }]), []);
  assert.deepEqual(validateRegistrationFields([...base, { label: "CV", name: "cv", type: "file" }]), []);
  assert.ok(validateRegistrationFields([...base, { label: "Age", name: "age", type: "number", minLength: 2 }]).length);
  assert.ok(validateRegistrationFields([...base, { label: "Bio", name: "bio", type: "text", minLength: 10, maxLength: 5 }]).length);
  assert.ok(validateRegistrationFields([...base, { label: "Age", name: "age", type: "number", min: 50, max: 10 }]).length);
});

test("normalize keeps rules", () => {
  const out = normalizeRegistrationFields([{ label: "Age", name: "age", type: "number", min: 1, max: 5 }]);
  assert.equal(out[0].min, 1);
  assert.equal(out[0].max, 5);
  assert.equal(out[0].minLength, null);
});

test("answers honour length, range and file rules", () => {
  const fields = [
    { label: "Bio", name: "bio", type: "text", minLength: 3, maxLength: 6, options: [] },
    { label: "Age", name: "age", type: "number", min: 18, max: 60, options: [] },
    { label: "CV", name: "cv", type: "file", required: true, options: [] },
  ];
  assert.deepEqual(validateAnswers(fields, { bio: "hello", age: 30, cv: "https://x.com/a.pdf" }), []);
  assert.equal(validateAnswers(fields, { bio: "hi", age: 30, cv: "https://x.com/a.pdf" }).length, 1);
  assert.equal(validateAnswers(fields, { bio: "toolongtext", age: 30, cv: "https://x.com/a.pdf" }).length, 1);
  assert.equal(validateAnswers(fields, { bio: "hello", age: 10, cv: "https://x.com/a.pdf" }).length, 1);
  assert.equal(validateAnswers(fields, { bio: "hello", age: 70, cv: "https://x.com/a.pdf" }).length, 1);
  assert.equal(validateAnswers(fields, { bio: "hello", age: 30 }).length, 1);
  assert.equal(validateAnswers(fields, { bio: "hello", age: 30, cv: "javascript:x" }).length, 1);
});

test("new landing templates are accepted, unknown rejected", () => {
  for (const template of ["modern", "minimal", "bold", "classic"]) {
    assert.deepEqual(validateLandingPage({ template }), []);
  }
  assert.ok(validateLandingPage({ template: "neon" }).length);
});
