const test = require("node:test");
const assert = require("node:assert/strict");

const {
  validateRegistrationFields,
  normalizeRegistrationFields,
} = require("../utils/registrationFormValidation");
const { validateLandingPage } = require("../utils/landingPageValidation");
const { validateAnswers } = require("../utils/registrationValidation");

test("registration form accepts valid text and choice fields", () => {
  const fields = [
    { label: "Full Name", name: "full_name", type: "text", required: true },
    { label: "City", name: "city", type: "dropdown", options: ["Patna", "Delhi"] },
  ];
  assert.deepEqual(validateRegistrationFields(fields), []);
});

test("registration form rejects duplicate names and invalid choices", () => {
  const fields = [
    { label: "First", name: "person", type: "text" },
    { label: "Second", name: "person", type: "radio", options: ["Yes"] },
  ];
  const errors = validateRegistrationFields(fields);
  assert.ok(errors.some((error) => error.includes("Duplicate field name")));
  assert.ok(errors.some((error) => error.includes("between 2 and 50")));
});

test("registration fields are sorted and order is normalized", () => {
  const fields = normalizeRegistrationFields([
    { label: "Email", name: "email", type: "email", order: 5 },
    { label: "Name", name: "name", type: "text", order: 1 },
  ]);
  assert.equal(fields[0].name, "name");
  assert.equal(fields[0].order, 0);
  assert.equal(fields[1].order, 1);
});

test("landing page rejects invalid template and color", () => {
  const errors = validateLandingPage({
    template: "unknown",
    theme: { primaryColor: "purple" },
    sections: [],
  });
  assert.ok(errors.some((error) => error.includes("template")));
  assert.ok(errors.some((error) => error.includes("primary color")));
});

test("landing page accepts valid template, theme and section", () => {
  const errors = validateLandingPage({
    template: "modern",
    theme: { primaryColor: "#123456", backgroundColor: "#fff", fontFamily: "Inter" },
    sections: [{
      type: "hero",
      title: "Welcome",
      content: { subtitle: "Hello" },
      order: 0,
      isVisible: true,
    }],
  });
  assert.deepEqual(errors, []);
});

test("answer validation rejects invalid email, missing required and invalid choice", () => {
  const fields = [
    { label: "Email", name: "email", type: "email", required: true },
    { label: "City", name: "city", type: "dropdown", required: true, options: ["Patna"] },
  ];
  const errors = validateAnswers(fields, { email: "not-an-email", city: "Delhi" });
  assert.ok(errors.some((error) => error.includes("valid email")));
  assert.ok(errors.some((error) => error.includes("valid option")));
});
