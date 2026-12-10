
const Event = require("../models/Event");

const {
  validateRegistrationFields,
  normalizeRegistrationFields,
} = require("../utils/registrationFormValidation");

const getOwnedEvent = async (eventId, organizationId) => {
  return Event.findOne({
    _id: eventId,
    organization: organizationId,
  });
};

// GET FORM CONFIGURATION
const getRegistrationForm = async (req, res) => {
  try {
    const event = await getOwnedEvent(
      req.params.id,
      req.organization._id
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      fields: event.registrationFields,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    console.error("Get registration form error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve registration form.",
    });
  }
};

// SAVE FORM CONFIGURATION
const saveRegistrationForm = async (req, res) => {
  try {
    const { fields } = req.body;

    const errors = validateRegistrationFields(fields);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Registration form validation failed.",
        errors,
      });
    }

    const emailField = fields.find((field) => field.type === "email");
    const nameField = fields.find((field) =>
      /^(name|full_?name)$/i.test(field.name) || /full name|your name/i.test(field.label)
    );
    if (!emailField || !nameField || !emailField.required || !nameField.required) {
      return res.status(400).json({
        success: false,
        message: "The registration form must include required name and email fields.",
      });
    }

    const event = await getOwnedEvent(
      req.params.id,
      req.organization._id
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot edit the form of a cancelled event.",
      });
    }

    event.registrationFields = normalizeRegistrationFields(fields);

    await event.save();

    return res.status(200).json({
      success: true,
      message: "Registration form saved successfully.",
      fields: event.registrationFields,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Save registration form error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save registration form.",
    });
  }
};

module.exports = {
  getRegistrationForm,
  saveRegistrationForm,
};
