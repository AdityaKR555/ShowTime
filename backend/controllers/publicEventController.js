const Event = require("../models/Event");

const publicEventData = (event) => ({
  id: event._id,
  name: event.name,
  slug: event.slug,
  description: event.description,
  category: event.category,
  date: event.date,
  startTime: event.startTime,
  endTime: event.endTime,
  mode: event.mode,
  venue: event.venue,
  meetingLink: event.meetingLink,
  organizerName: event.organizerName,
  contactEmail: event.contactEmail,
  contactPhone: event.contactPhone,
  banner: event.banner,
  logo: event.logo,
  images: event.images || [],
  promoVideo: event.promoVideo || "",
  landingPage: event.landingPage,
  registrationFields: event.registrationFields,
  ticketCategories: event.ticketCategories
    .filter((ticket) => ticket.isActive)
    .map((ticket) => ({
      id: ticket._id,
      name: ticket.name,
      description: ticket.description,
      price: ticket.price,
      remaining: Math.max(0, ticket.quantity - ticket.sold),
    })),
  registrationSettings: event.registrationSettings,
});

const getPublicEvent = async (req, res) => {
  try {
    const event = await Event.findOne({ slug: req.params.slug, status: "published", takenDown: { $ne: true } });
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });

    const now = new Date();
    const settings = event.registrationSettings;
    const registrationOpen =
      settings.isOpen &&
      (!settings.startDate || now >= settings.startDate) &&
      (!settings.endDate || now <= settings.endDate) &&
      (settings.maxRegistrations === null || event.registrationsCount < settings.maxRegistrations) &&
      event.ticketCategories.some((ticket) => ticket.isActive && ticket.sold < ticket.quantity);

    return res.json({
      success: true,
      event: publicEventData(event),
      registrationOpen,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to load event." });
  }
};

module.exports = { getPublicEvent, publicEventData };
