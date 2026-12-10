const Event = require("../models/Event");
const Registration = require("../models/Registration");
const slugify = require("slugify");
const { validateMedia } = require("../utils/mediaValidation");
const { countPerDay } = require("../utils/timeSeries");

const createUniqueSlug = async (name, excludeId = null) => {
  const base = slugify(name, { lower: true, strict: true, trim: true }) || "event";
  let slug = base;
  let counter = 1;

  while (await Event.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${base}-${counter}`;
    counter += 1;
  }
  return slug;
};

const validTime = (value) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

const createEvent = async (req, res) => {
  try {
    const {
      name, description, category, date, startTime, endTime, mode,
      venue, meetingLink, organizerName, contactEmail, contactPhone, banner, logo, images, promoVideo,
    } = req.body;

    if (![name, description, category, date, startTime, endTime, mode].every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ success: false, message: "Please provide all required event details." });
    }
    if (!["online", "offline"].includes(mode)) {
      return res.status(400).json({ success: false, message: "Invalid event mode." });
    }
    if (!validTime(startTime) || !validTime(endTime) || startTime >= endTime) {
      return res.status(400).json({ success: false, message: "Provide valid 24-hour start and end times. End must be after start." });
    }
    if (mode === "offline" && !String(venue || "").trim()) {
      return res.status(400).json({ success: false, message: "Venue is required for offline events." });
    }
    if (mode === "online" && !String(meetingLink || "").trim()) {
      return res.status(400).json({ success: false, message: "Meeting link is required for online events." });
    }

    const mediaError = validateMedia({ images, promoVideo });
    if (mediaError) return res.status(400).json({ success: false, message: mediaError });

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid event date." });
    }

    const event = await Event.create({
      organization: req.organization._id,
      name: name.trim(),
      slug: await createUniqueSlug(name),
      description: description.trim(),
      category: category.trim(),
      date: parsedDate,
      startTime,
      endTime,
      mode,
      venue,
      meetingLink,
      organizerName,
      contactEmail,
      contactPhone,
      banner,
      logo,
      images: images || [],
      promoVideo: promoVideo || "",
    });

    return res.status(201).json({ success: true, message: "Event created successfully.", event });
  } catch (error) {
    console.error("Create event error:", error);
    return res.status(error.code === 11000 ? 409 : 500).json({
      success: false,
      message: error.code === 11000 ? "An event with this slug already exists. Please retry." : "Unable to create event.",
    });
  }
};

const getMyEvents = async (req, res) => {
  try {
    const events = await Event.find({ organization: req.organization._id }).sort({ createdAt: -1 });
    return res.json({ success: true, count: events.length, events });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to load events." });
  }
};

const getEventById = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organization: req.organization._id });
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });
    return res.json({ success: true, event });
  } catch (error) {
    return res.status(error.name === "CastError" ? 400 : 500).json({
      success: false, message: error.name === "CastError" ? "Invalid event ID." : "Unable to load event.",
    });
  }
};

const updateEvent = async (req, res) => {
  try {
    const allowedFields = [
      "name", "description", "category", "date", "startTime", "endTime", "mode",
      "venue", "meetingLink", "organizerName", "contactEmail", "contactPhone", "banner", "logo", "images", "promoVideo",
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: "No editable event fields provided." });
    }
    const mediaError = validateMedia(updates);
    if (mediaError) return res.status(400).json({ success: false, message: mediaError });
    if (updates.name !== undefined) {
      if (typeof updates.name !== "string" || !updates.name.trim()) {
        return res.status(400).json({ success: false, message: "Event name is required." });
      }
      updates.name = updates.name.trim();
    }
    if (updates.mode && !["online", "offline"].includes(updates.mode)) {
      return res.status(400).json({ success: false, message: "Invalid event mode." });
    }
    if (updates.startTime || updates.endTime) {
      const eventTimes = await Event.findOne({ _id: req.params.id, organization: req.organization._id }).select("startTime endTime");
      if (!eventTimes) return res.status(404).json({ success: false, message: "Event not found." });
      const start = updates.startTime || eventTimes.startTime;
      const end = updates.endTime || eventTimes.endTime;
      if (!validTime(start) || !validTime(end) || start >= end) {
        return res.status(400).json({ success: false, message: "Invalid event start or end time." });
      }
    }
    if (updates.date && Number.isNaN(new Date(updates.date).getTime())) {
      return res.status(400).json({ success: false, message: "Invalid event date." });
    }

    const current = await Event.findOne({ _id: req.params.id, organization: req.organization._id });
    if (!current) return res.status(404).json({ success: false, message: "Event not found." });
    const finalMode = updates.mode || current.mode;
    const finalVenue = updates.venue !== undefined ? updates.venue : current.venue;
    const finalMeetingLink = updates.meetingLink !== undefined ? updates.meetingLink : current.meetingLink;
    if (finalMode === "offline" && !String(finalVenue || "").trim()) {
      return res.status(400).json({ success: false, message: "Venue is required for offline events." });
    }
    if (finalMode === "online" && !String(finalMeetingLink || "").trim()) {
      return res.status(400).json({ success: false, message: "Meeting link is required for online events." });
    }
    if (current.status === "cancelled") {
      return res.status(400).json({ success: false, message: "Cancelled events cannot be edited." });
    }
    if (updates.name) updates.slug = await createUniqueSlug(updates.name, current._id);

    Object.assign(current, updates);
    await current.save();

    return res.json({ success: true, message: "Event updated successfully.", event: current });
  } catch (error) {
    return res.status(error.name === "CastError" ? 400 : 500).json({
      success: false, message: error.name === "CastError" ? "Invalid event ID." : "Unable to update event.",
    });
  }
};

const updateEventStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["draft", "published", "cancelled"].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be draft, published or cancelled." });
    }

    const event = await Event.findOne({ _id: req.params.id, organization: req.organization._id });
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });

    if (status === "published" && event.takenDown) {
      return res.status(403).json({ success: false, message: "This event was taken down by the platform admin and cannot be published." });
    }

    if (status === "published") {
      if (!event.ticketCategories.some((ticket) => ticket.isActive)) {
        return res.status(400).json({ success: false, message: "Add an active ticket category before publishing." });
      }
      if (!event.registrationFields.length) {
        return res.status(400).json({ success: false, message: "Add registration fields before publishing." });
      }
      const emailField = event.registrationFields.find((field) => field.type === "email");
      const nameField = event.registrationFields.find((field) =>
        /^(name|full_?name)$/i.test(field.name) || /full name|your name/i.test(field.label)
      );
      if (!emailField || !nameField || !emailField.required || !nameField.required) {
        return res.status(400).json({ success: false, message: "The registration form must include required name and email fields." });
      }
    }

    event.status = status;
    await event.save();
    return res.json({ success: true, message: `Event ${status} successfully.`, event });
  } catch (error) {
    return res.status(error.name === "CastError" ? 400 : 500).json({
      success: false, message: error.name === "CastError" ? "Invalid event ID." : "Unable to update event status.",
    });
  }
};

const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organization: req.organization._id });
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });

    const registrations = await Registration.countDocuments({ event: event._id });
    if (registrations > 0) {
      return res.status(409).json({
        success: false,
        message: "This event has registration records. Cancel the event instead to preserve attendee history.",
      });
    }

    await event.deleteOne();
    return res.json({ success: true, message: "Event deleted successfully." });
  } catch (error) {
    return res.status(error.name === "CastError" ? 400 : 500).json({
      success: false, message: error.name === "CastError" ? "Invalid event ID." : "Unable to delete event.",
    });
  }
};

// GET /api/events/:id/stats - numbers for one event's overview
const getEventStats = async (req, res) => {
  try {
    const event = await Event.findOne({ _id: req.params.id, organization: req.organization._id });
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });

    const registrations = await Registration.find({ event: event._id, status: "confirmed" })
      .select("createdAt checkedIn ticketCategory").lean();

    const tickets = event.ticketCategories.map((ticket) => ({
      id: ticket._id,
      name: ticket.name,
      isActive: ticket.isActive,
      quantity: ticket.quantity,
      sold: ticket.sold || 0,
      remaining: Math.max(0, ticket.quantity - (ticket.sold || 0)),
    }));
    const capacity = tickets.reduce((sum, ticket) => sum + ticket.quantity, 0);
    const max = event.registrationSettings?.maxRegistrations;
    const seatsLimit = max === null || max === undefined ? capacity : Math.min(capacity, max);
    const total = registrations.length;
    const checkedIn = registrations.filter((item) => item.checkedIn).length;

    return res.json({
      success: true,
      stats: {
        totalRegistrations: total,
        checkedIn,
        attendanceRate: total ? Math.round((checkedIn / total) * 100) : 0,
        capacity: seatsLimit,
        seatsRemaining: Math.max(0, seatsLimit - total),
        tickets,
        registrationsOverTime: countPerDay(registrations.map((item) => item.createdAt), 30),
      },
    });
  } catch (error) {
    const bad = error.name === "CastError";
    return res.status(bad ? 400 : 500).json({ success: false, message: bad ? "Invalid event ID." : "Unable to load event stats." });
  }
};

module.exports = {
  getEventStats, createEvent, getMyEvents, getEventById, updateEvent, updateEventStatus, deleteEvent };
