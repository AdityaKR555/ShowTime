const FIELD_TYPES = [
  "text",
  "textarea",
  "email",
  "phone",
  "number",
  "dropdown",
  "radio",
  "checkbox",
  "date",
  "file",
];

const CHOICE_TYPES = ["dropdown", "radio", "checkbox"];

const isPlainObject = (value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const isRuleNumber = (value) => value === null || value === undefined || (typeof value === "number" && Number.isFinite(value));

// Custom validation rules: length limits for text, value limits for numbers.
const validateRules = (field, position) => {
  const errors = [];
  const { minLength, maxLength, min, max } = field;
  const textType = ["text", "textarea"].includes(field.type);

  if (![minLength, maxLength, min, max].every(isRuleNumber)) {
    return [`Field ${position} validation rules must be numbers.`];
  }
  if ((minLength != null || maxLength != null) && !textType) {
    errors.push(`Field ${position}: length rules only apply to text fields.`);
  }
  if ((min != null || max != null) && field.type !== "number") {
    errors.push(`Field ${position}: min/max rules only apply to number fields.`);
  }
  if (minLength != null && (!Number.isInteger(minLength) || minLength < 0)) errors.push(`Field ${position} has an invalid minimum length.`);
  if (maxLength != null && (!Number.isInteger(maxLength) || maxLength < 1 || maxLength > 5000)) errors.push(`Field ${position} has an invalid maximum length.`);
  if (minLength != null && maxLength != null && minLength > maxLength) errors.push(`Field ${position}: minimum length cannot exceed maximum length.`);
  if (min != null && max != null && min > max) errors.push(`Field ${position}: min cannot exceed max.`);
  return errors;
};

const validateRegistrationFields = (fields) => {
  const errors = [];

  if (!Array.isArray(fields)) {
    return ["Fields must be an array."];
  }

  if (fields.length === 0) {
    return ["At least one registration field is required."];
  }

  if (fields.length > 30) {
    return ["A maximum of 30 registration fields is allowed."];
  }

  const names = new Set();

  fields.forEach((field, index) => {
    const position = index + 1;

    if (!isPlainObject(field)) {
      errors.push(`Field ${position} must be an object.`);
      return;
    }

    const allowedKeys = [
      "label",
      "name",
      "type",
      "placeholder",
      "required",
      "options",
      "order",
      "minLength",
      "maxLength",
      "min",
      "max",
    ];

    if (Object.keys(field).some((key) => !allowedKeys.includes(key))) {
      errors.push(`Field ${position} contains unsupported properties.`);
    }

    if (
      typeof field.label !== "string" ||
      !field.label.trim() ||
      field.label.trim().length > 80
    ) {
      errors.push(`Field ${position} must have a label of 1–80 characters.`);
    }

    if (
      typeof field.name !== "string" ||
      !/^[a-z][a-z0-9_]{1,39}$/.test(field.name)
    ) {
      errors.push(
        `Field ${position} name must be 2–40 characters, start with a lowercase letter, and contain only lowercase letters, numbers or underscores.`,
      );
    } else {
      if (names.has(field.name)) {
        errors.push(`Duplicate field name: ${field.name}.`);
      }
      names.add(field.name);
    }

    if (!FIELD_TYPES.includes(field.type)) {
      errors.push(`Field ${position} has an unsupported field type.`);
    }

    if (
      field.placeholder !== undefined &&
      (typeof field.placeholder !== "string" || field.placeholder.length > 120)
    ) {
      errors.push(`Field ${position} has an invalid placeholder.`);
    }

    if (field.required !== undefined && typeof field.required !== "boolean") {
      errors.push(`Field ${position} required must be true or false.`);
    }

    if (
      field.order !== undefined &&
      (!Number.isInteger(field.order) || field.order < 0)
    ) {
      errors.push(`Field ${position} has an invalid order.`);
    }

    errors.push(...validateRules(field, position));

    if (field.options !== undefined && !Array.isArray(field.options)) {
      errors.push(`Field ${position} options must be an array.`);
    }

    if (CHOICE_TYPES.includes(field.type)) {
      if (
        !Array.isArray(field.options) ||
        field.options.length < 2 ||
        field.options.length > 50
      ) {
        errors.push(`Field ${position} must have between 2 and 50 options.`);
      } else {
        const normalizedOptions = field.options.map((option) =>
          typeof option === "string" ? option.trim() : "",
        );

        if (
          normalizedOptions.some((option) => !option || option.length > 100)
        ) {
          errors.push(
            `Field ${position} options must be 1–100 characters each.`,
          );
        }

        if (
          new Set(normalizedOptions.map((option) => option.toLowerCase()))
            .size !== normalizedOptions.length
        ) {
          errors.push(`Field ${position} contains duplicate options.`);
        }
      }
    } else if (field.options !== undefined && field.options.length > 0) {
      errors.push(
        `Field ${position} cannot have options for the ${field.type} type.`,
      );
    }
  });

  return errors;
};

const normalizeRegistrationFields = (fields) => {
  return fields
    .map((field, index) => ({
      label: field.label.trim(),
      name: field.name.trim(),
      type: field.type,
      placeholder: field.placeholder?.trim() || "",
      required: field.required ?? false,
      options: CHOICE_TYPES.includes(field.type)
        ? field.options.map((option) => option.trim())
        : [],
      order: field.order ?? index,
      minLength: field.minLength ?? null,
      maxLength: field.maxLength ?? null,
      min: field.min ?? null,
      max: field.max ?? null,
    }))
    .sort((a, b) => a.order - b.order)
    .map((field, index) => ({
      ...field,
      order: index,
    }));
};

module.exports = {
  validateRegistrationFields,
  normalizeRegistrationFields,
  FIELD_TYPES,
  CHOICE_TYPES,
};
