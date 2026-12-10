const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const isPhone = (value) => /^\+?[0-9\s()-]{7,20}$/.test(value);

const validateAnswers = (fields, answers) => {
  const errors = [];

  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    return ["Answers must be an object."];
  }

  const allowedNames = new Set(fields.map((field) => field.name));

  for (const key of Object.keys(answers)) {
    if (!allowedNames.has(key)) errors.push(`Unknown form field: ${key}.`);
  }

  for (const field of fields) {
    const value = answers[field.name];
    const empty = value === undefined || value === null || value === "";

    if (field.required && (empty || (Array.isArray(value) && value.length === 0))) {
      errors.push(`${field.label} is required.`);
      continue;
    }
    if (empty) continue;

    switch (field.type) {
      case "text":
      case "textarea":
        if (typeof value !== "string" || value.length > (field.type === "textarea" ? 5000 : 500)) {
          errors.push(`${field.label} must be valid text.`);
        } else if (field.minLength != null && value.length < field.minLength) {
          errors.push(`${field.label} must be at least ${field.minLength} characters.`);
        } else if (field.maxLength != null && value.length > field.maxLength) {
          errors.push(`${field.label} must be at most ${field.maxLength} characters.`);
        }
        break;
      case "email":
        if (typeof value !== "string" || !isEmail(value)) errors.push(`${field.label} must be a valid email.`);
        break;
      case "phone":
        if (typeof value !== "string" || !isPhone(value)) errors.push(`${field.label} must be a valid phone number.`);
        break;
      case "number":
        if (typeof value !== "number" || !Number.isFinite(value)) errors.push(`${field.label} must be a number.`);
        else if (field.min != null && value < field.min) errors.push(`${field.label} must be at least ${field.min}.`);
        else if (field.max != null && value > field.max) errors.push(`${field.label} must be at most ${field.max}.`);
        break;
      case "date":
        if (typeof value !== "string" || Number.isNaN(Date.parse(value))) errors.push(`${field.label} must be a valid date.`);
        break;
      case "file":
        // The file is uploaded first (POST /api/public/events/:slug/upload); the answer is its URL.
        if (typeof value !== "string" || value.length > 500 || !/^https?:\/\//.test(value)) {
          errors.push(`${field.label} must be an uploaded file.`);
        }
        break;
      case "dropdown":
      case "radio":
        if (typeof value !== "string" || !field.options.includes(value)) {
          errors.push(`Choose a valid option for ${field.label}.`);
        }
        break;
      case "checkbox":
        if (!Array.isArray(value) || value.some((item) => !field.options.includes(item))) {
          errors.push(`Choose valid options for ${field.label}.`);
        }
        break;
      default:
        errors.push(`${field.label} has an unsupported field type.`);
    }
  }

  return errors;
};

module.exports = { validateAnswers, isEmail, isPhone };
