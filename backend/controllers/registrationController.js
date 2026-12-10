const crypto = require("crypto");
const mongoose = require("mongoose");
const QRCode = require("qrcode");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { validateAnswers } = require("../utils/registrationValidation");
const { sendEmail } = require("../services/emailService");

const makeCode = () => `SHOW-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

const reserveTicket = async (eventId, ticketId, now) => {
  const ticketObjectId = ticketId;
  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: "published",
      takenDown: { $ne: true },
      "registrationSettings.isOpen": true,
      $and: [
        { $or: [{ "registrationSettings.startDate": null }, { "registrationSettings.startDate": { $exists: false } }, { "registrationSettings.startDate": { $lte: now } }] },
        { $or: [{ "registrationSettings.endDate": null }, { "registrationSettings.endDate": { $exists: false } }, { "registrationSettings.endDate": { $gte: now } }] },
      ],
      $expr: {
        $and: [
          {
            $or: [
              { $eq: [{ $ifNull: ["$registrationSettings.maxRegistrations", null] }, null] },
              { $lt: [{ $ifNull: ["$registrationsCount", 0] }, "$registrationSettings.maxRegistrations"] },
            ],
          },
          {
            $let: {
              vars: {
                selected: {
                  $arrayElemAt: [
                    { $filter: { input: "$ticketCategories", as: "ticket", cond: { $eq: ["$$ticket._id", ticketObjectId] } } },
                    0,
                  ],
                },
              },
              in: {
                $and: [
                  { $ne: ["$$selected", null] },
                  { $eq: ["$$selected.isActive", true] },
                  { $gt: ["$$selected.quantity", { $ifNull: ["$$selected.sold", 0] }] },
                ],
              },
            },
          },
        ],
      },
    },
    [
      {
        $set: {
          registrationsCount: { $add: [{ $ifNull: ["$registrationsCount", 0] }, 1] },
          ticketCategories: {
            $map: {
              input: "$ticketCategories",
              as: "ticket",
              in: {
                $cond: [
                  { $eq: ["$$ticket._id", ticketObjectId] },
                  { $mergeObjects: ["$$ticket", { sold: { $add: [{ $ifNull: ["$$ticket.sold", 0] }, 1] } }] },
                  "$$ticket",
                ],
              },
            },
          },
        },
      },
    ],
    // Mongoose 7+ refuses an aggregation-pipeline update unless updatePipeline is set.
    { new: true, updatePipeline: true },
  );

  return event;
};

const releaseTicket = async (eventId, ticketId) => {
  await Event.updateOne(
    { _id: eventId, "ticketCategories._id": ticketId, registrationsCount: { $gt: 0 } },
    {
      $inc: {
        registrationsCount: -1,
        "ticketCategories.$.sold": -1,
      },
    },
  );
};

const createRegistration = async (req, res) => {
  let reservedEvent = null;
  let ticketId = null;

  try {
    const { ticketCategoryId, answers } = req.body;
    if (!ticketCategoryId || !/^[a-f\d]{24}$/i.test(ticketCategoryId)) {
      return res.status(400).json({ success: false, message: "Select a valid ticket category." });
    }

    const event = await Event.findOne({ slug: req.params.slug, status: "published", takenDown: { $ne: true } });
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });

    const errors = validateAnswers(event.registrationFields, answers);
    if (errors.length) {
      return res.status(400).json({ success: false, message: "Please correct the registration form.", errors });
    }

    const nameField = event.registrationFields.find((field) => /^(full_?name|name)$/i.test(field.name) || /full name|your name/i.test(field.label));
    const emailField = event.registrationFields.find((field) => field.type === "email");
    const phoneField = event.registrationFields.find((field) => field.type === "phone");
    const attendeeName = nameField ? answers[nameField.name] : null;
    const attendeeEmail = emailField ? answers[emailField.name] : null;

    if (typeof attendeeName !== "string" || !attendeeName.trim()) {
      return res.status(400).json({ success: false, message: "The registration form must include a required name field." });
    }
    if (typeof attendeeEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(attendeeEmail)) {
      return res.status(400).json({ success: false, message: "The registration form must include a valid email field." });
    }

    const now = new Date();
    const duplicate = await Registration.findOne({
      event: event._id,
      attendeeEmail: attendeeEmail.toLowerCase().trim(),
      status: "confirmed",
    });
    if (duplicate) {
      return res.status(409).json({ success: false, message: "This email is already registered for the event." });
    }

    ticketId = new mongoose.Types.ObjectId(ticketCategoryId);
    reservedEvent = await reserveTicket(event._id, ticketId, now);
    if (!reservedEvent) {
      return res.status(409).json({
        success: false,
        message: "Registration is closed or the selected ticket category is sold out.",
      });
    }

    const ticket = reservedEvent.ticketCategories.id(ticketId);
    const registrationCode = makeCode();
    const qrCode = await QRCode.toDataURL(registrationCode);

    const registration = await Registration.create({
      event: reservedEvent._id,
      organization: reservedEvent.organization,
      ticketCategory: ticket._id,
      ticketName: ticket.name,
      registrationCode,
      attendeeName: attendeeName.trim(),
      attendeeEmail: attendeeEmail.toLowerCase().trim(),
      attendeePhone: phoneField ? String(answers[phoneField.name] || "") : "",
      answers,
      formSnapshot: event.registrationFields.map((field) => field.toObject()),
    });
    // Emails must never make the attendee wait: the registration is already saved.
    // We wait at most 5 seconds for the confirmation email, then answer anyway
    // (the email keeps sending in the background).
    const confirmation = sendEmail({
      to: registration.attendeeEmail,
      subject: `Registration confirmed: ${event.name}`,
      html: `<h2>You're registered!</h2><p>Your registration for <strong>${escapeHtml(event.name)}</strong> is confirmed.</p><p>Registration ID: <strong>${registrationCode}</strong></p><p>Ticket: ${escapeHtml(ticket.name)}</p><p>Please keep this QR code for event check-in:</p><img alt="Registration QR code" src="${qrCode}" /><p>${event.date.toDateString()} · ${escapeHtml(event.startTime)}</p>`,
    }).catch((emailError) => {
      console.error("Confirmation email failed:", emailError.message);
      return false;
    });
    const emailSent = await Promise.race([
      confirmation,
      new Promise((resolve) => setTimeout(() => resolve(false), 5000)),
    ]);

    // Organizer notification is fire-and-forget.
    if (event.contactEmail) {
      sendEmail({
        to: event.contactEmail,
        subject: `New registration: ${event.name}`,
        html: `<p>A new participant registered for <strong>${escapeHtml(event.name)}</strong>.</p><p>Name: ${escapeHtml(registration.attendeeName)}</p><p>Email: ${escapeHtml(registration.attendeeEmail)}</p><p>Ticket: ${escapeHtml(ticket.name)}</p><p>Registration ID: ${registrationCode}</p>`,
      }).catch((emailError) => console.error("Organizer notification failed:", emailError.message));
    }

    return res.status(201).json({
      success: true,
      message: "Registration completed successfully.",
      registration: {
        id: registration._id,
        registrationCode,
        attendeeName: registration.attendeeName,
        attendeeEmail: registration.attendeeEmail,
        ticketName: registration.ticketName,
        eventName: event.name,
        eventDate: event.date,
        qrCode,
        emailSent,
      },
    });
  } catch (error) {
    if (reservedEvent && ticketId) {
      try { await releaseTicket(reservedEvent._id, ticketId); } catch (rollbackError) {
        console.error("Ticket rollback failed:", rollbackError.message);
      }
    }
    console.error("Registration error:", error);
    return res.status(500).json({ success: false, message: "Registration could not be completed." });
  }
};

const getRegistration = async (req, res) => {
  try {
    const registration = await Registration.findOne({
      registrationCode: req.params.code.toUpperCase(),
      organization: req.organization._id,
    }).populate("event", "name date slug");
    if (!registration) return res.status(404).json({ success: false, message: "Registration not found." });
    return res.json({ success: true, registration });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to load registration." });
  }
};

const cancelRegistration = async (req, res) => {
  try {
    const registration = await Registration.findOneAndUpdate(
      {
        _id: req.params.id,
        organization: req.organization._id,
        status: "confirmed",
        checkedIn: false,
      },
      { $set: { status: "cancelled" } },
      { new: true },
    );

    if (!registration) {
      const existing = await Registration.findOne({
        _id: req.params.id,
        organization: req.organization._id,
      });
      if (existing?.checkedIn) {
        return res.status(400).json({ success: false, message: "A checked-in registration cannot be cancelled." });
      }
      return res.status(404).json({ success: false, message: "Confirmed registration not found." });
    }

    await releaseTicket(registration.event, registration.ticketCategory);
    return res.json({ success: true, message: "Registration cancelled and ticket capacity restored." });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to cancel registration." });
  }
};

const checkInRegistration = async (req, res) => {
  try {
    const { registrationCode } = req.body;
    if (typeof registrationCode !== "string" || !registrationCode.trim()) {
      return res.status(400).json({ success: false, message: "Registration code is required." });
    }

    const registration = await Registration.findOneAndUpdate(
      {
        registrationCode: registrationCode.trim().toUpperCase(),
        organization: req.organization._id,
        status: "confirmed",
        checkedIn: false,
      },
      { $set: { checkedIn: true, checkedInAt: new Date() } },
      { new: true },
    );

    if (!registration) {
      const existing = await Registration.findOne({
        registrationCode: registrationCode.trim().toUpperCase(),
        organization: req.organization._id,
      });
      return res.status(404).json({
        success: false,
        message: existing?.checkedIn ? "This ticket has already been checked in." : "Valid registration not found.",
      });
    }

    return res.json({
      success: true,
      message: "Attendee checked in successfully.",
      attendee: {
        name: registration.attendeeName,
        email: registration.attendeeEmail,
        ticket: registration.ticketName,
        registrationCode: registration.registrationCode,
        checkedInAt: registration.checkedInAt,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Check-in failed." });
  }
};

module.exports = {
  createRegistration,
  getRegistration,
  cancelRegistration,
  checkInRegistration,
};