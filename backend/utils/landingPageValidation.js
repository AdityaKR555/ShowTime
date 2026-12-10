
const SECTION_TYPES = [
  "hero",
  "about",
  "highlights",
  "schedule",
  "speakers",
  "sponsors",
  "venue",
  "faq",
  "contact",
];

const TEMPLATES = ["modern", "minimal", "bold", "classic"];

const FONTS = [
  "Inter",
  "Roboto",
  "Poppins",
  "Montserrat",
  "Lato",
  "Open Sans",
  "Playfair Display",
];

const isPlainObject = (value) => {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
};

const isValidColor = (value) => {
  return typeof value === "string" &&
    /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value);
};

const validateLandingPage = (landingPage) => {
  const errors = [];

  if (!isPlainObject(landingPage)) {
    return ["Landing page must be an object."];
  }

  const allowedKeys = ["template", "theme", "sections"];

  if (Object.keys(landingPage).some(
    (key) => !allowedKeys.includes(key)
  )) {
    errors.push("Invalid landing page property.");
  }

  if (
    landingPage.template !== undefined &&
    !TEMPLATES.includes(landingPage.template)
  ) {
    errors.push("Invalid landing page template.");
  }

  if (
    landingPage.theme !== undefined &&
    !isPlainObject(landingPage.theme)
  ) {
    errors.push("Theme must be an object.");
  }

  if (isPlainObject(landingPage.theme)) {
    const { primaryColor, backgroundColor, fontFamily } =
      landingPage.theme;

    const themeKeys = [
      "primaryColor",
      "backgroundColor",
      "fontFamily",
    ];

    if (Object.keys(landingPage.theme).some(
      (key) => !themeKeys.includes(key)
    )) {
      errors.push("Invalid theme property.");
    }

    if (
      primaryColor !== undefined &&
      !isValidColor(primaryColor)
    ) {
      errors.push("Invalid primary color.");
    }

    if (
      backgroundColor !== undefined &&
      !isValidColor(backgroundColor)
    ) {
      errors.push("Invalid background color.");
    }

    if (
      fontFamily !== undefined &&
      !FONTS.includes(fontFamily)
    ) {
      errors.push("Unsupported font family.");
    }
  }

  if (
    landingPage.sections !== undefined &&
    !Array.isArray(landingPage.sections)
  ) {
    errors.push("Sections must be an array.");
  }

  if (Array.isArray(landingPage.sections)) {
    if (landingPage.sections.length > 20) {
      errors.push("Maximum 20 sections allowed.");
    }

    const sectionIds = new Set();

    landingPage.sections.forEach((section, index) => {
      if (!isPlainObject(section)) {
        errors.push(`Section ${index + 1} must be an object.`);
        return;
      }

      const allowedSectionKeys = [
        "_id",
        "type",
        "title",
        "content",
        "order",
        "isVisible",
      ];

      if (Object.keys(section).some(
        (key) => !allowedSectionKeys.includes(key)
      )) {
        errors.push(`Section ${index + 1} contains invalid properties.`);
      }

      if (!SECTION_TYPES.includes(section.type)) {
        errors.push(`Section ${index + 1} has an invalid type.`);
      }

      if (
        typeof section.title !== "string" ||
        section.title.length > 150
      ) {
        errors.push(`Section ${index + 1} has an invalid title.`);
      }

      if (!isPlainObject(section.content)) {
        errors.push(`Section ${index + 1} content must be an object.`);
      } else if (
        Buffer.byteLength(JSON.stringify(section.content), "utf8") >
        20000
      ) {
        errors.push(`Section ${index + 1} content is too large.`);
      }

      if (
        !Number.isInteger(section.order) ||
        section.order < 0
      ) {
        errors.push(`Section ${index + 1} has an invalid order.`);
      }

      if (typeof section.isVisible !== "boolean") {
        errors.push(`Section ${index + 1} has an invalid visibility value.`);
      }

      if (section._id !== undefined) {
        if (
          typeof section._id !== "string" ||
          !/^[a-fA-F0-9]{24}$/.test(section._id)
        ) {
          errors.push(`Section ${index + 1} has an invalid ID.`);
        } else if (sectionIds.has(section._id)) {
          errors.push("Duplicate section IDs are not allowed.");
        } else {
          sectionIds.add(section._id);
        }
      }
    });
  }

  return errors;
};

module.exports = {
  validateLandingPage,
  SECTION_TYPES,
  TEMPLATES,
  FONTS,
};
