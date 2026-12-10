const Event = require("../models/Event");

const getOwnedEvent = (id, organization) => Event.findOne({ _id: id, organization });

const getTickets = async (req, res) => {
  try {
    const event = await getOwnedEvent(req.params.id, req.organization._id);
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });

    const tickets = event.ticketCategories.map((ticket) => ({
      ...ticket.toObject(),
      remaining: Math.max(0, ticket.quantity - ticket.sold),
    }));

    return res.json({ success: true, tickets, registrationSettings: event.registrationSettings });
  } catch (error) {
    return res.status(error.name === "CastError" ? 400 : 500).json({
      success: false, message: error.name === "CastError" ? "Invalid event ID." : "Unable to load tickets.",
    });
  }
};

const updateTickets = async (req, res) => {
  try {
    const { tickets, registrationSettings = {} } = req.body;
    if (!registrationSettings || typeof registrationSettings !== "object" || Array.isArray(registrationSettings)) {
      return res.status(400).json({ success: false, message: "Registration settings must be an object." });
    }
    if (registrationSettings.isOpen !== undefined && typeof registrationSettings.isOpen !== "boolean") {
      return res.status(400).json({ success: false, message: "isOpen must be true or false." });
    }
    if (!Array.isArray(tickets) || tickets.length === 0 || tickets.length > 20) {
      return res.status(400).json({ success: false, message: "Provide between 1 and 20 ticket categories." });
    }

    const names = new Set();
    for (const ticket of tickets) {
      if (!ticket || typeof ticket.name !== "string" || !ticket.name.trim()) {
        return res.status(400).json({ success: false, message: "Every ticket needs a name." });
      }
      if (!Number.isInteger(ticket.quantity) || ticket.quantity < 1) {
        return res.status(400).json({ success: false, message: "Ticket quantity must be a positive whole number." });
      }
      if (ticket.price !== undefined && ticket.price !== 0) {
        return res.status(400).json({ success: false, message: "Showtime currently supports free ticket categories only." });
      }
      const key = ticket.name.trim().toLowerCase();
      if (names.has(key)) return res.status(400).json({ success: false, message: "Ticket names must be unique." });
      names.add(key);
    }

    const max = registrationSettings.maxRegistrations;
    if (max !== undefined && max !== null && (!Number.isInteger(max) || max < 1)) {
      return res.status(400).json({ success: false, message: "Maximum registrations must be a positive whole number." });
    }

    const startDate = registrationSettings.startDate ? new Date(registrationSettings.startDate) : null;
    const endDate = registrationSettings.endDate ? new Date(registrationSettings.endDate) : null;
    if ((startDate && Number.isNaN(startDate.getTime())) || (endDate && Number.isNaN(endDate.getTime()))) {
      return res.status(400).json({ success: false, message: "Invalid registration dates." });
    }
    if (startDate && endDate && startDate >= endDate) {
      return res.status(400).json({ success: false, message: "Registration end must be after its start." });
    }

    const event = await getOwnedEvent(req.params.id, req.organization._id);
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });
    if (event.status === "cancelled") {
      return res.status(400).json({ success: false, message: "Cannot edit tickets for a cancelled event." });
    }

    if (max !== undefined && max !== null && max < event.registrationsCount) {
      return res.status(400).json({ success: false, message: "Maximum registrations cannot be lower than registrations already received." });
    }

    const currentById = new Map(event.ticketCategories.map((ticket) => [String(ticket._id), ticket]));
    const nextTickets = [];
    for (const input of tickets) {
      const existing = input._id ? currentById.get(String(input._id)) : null;
      if (input._id && !existing) {
        return res.status(400).json({ success: false, message: "Invalid ticket category ID." });
      }
      if (existing && input.quantity < existing.sold) {
        return res.status(400).json({ success: false, message: `Quantity for ${existing.name} cannot be lower than tickets already sold.` });
      }
      nextTickets.push({
        ...(existing ? { _id: existing._id, sold: existing.sold } : {}),
        name: input.name.trim(),
        description: String(input.description || "").trim().slice(0, 500),
        price: input.price ?? 0,
        quantity: input.quantity,
        isActive: input.isActive !== false,
      });
    }

    const retainedIds = new Set(nextTickets.map((ticket) => String(ticket._id || "")));
    const removedSoldTicket = event.ticketCategories.find(
      (ticket) => ticket.sold > 0 && !retainedIds.has(String(ticket._id))
    );
    if (removedSoldTicket) {
      return res.status(400).json({
        success: false,
        message: `Cannot remove ${removedSoldTicket.name} because it already has registrations.`,
      });
    }

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: event._id,
        organization: req.organization._id,
        registrationsCount: event.registrationsCount,
      },
      {
        $set: {
          ticketCategories: nextTickets,
          registrationSettings: {
            isOpen: registrationSettings.isOpen !== false,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            maxRegistrations: max ?? null,
          },
        },
      },
      { new: true, runValidators: true },
    );

    if (!updatedEvent) {
      return res.status(409).json({
        success: false,
        message: "A registration was received while saving ticket settings. Reload the event and try again.",
      });
    }

    return res.json({ success: true, message: "Ticket settings saved.", tickets: updatedEvent.ticketCategories });
  } catch (error) {
    return res.status(error.name === "CastError" ? 400 : 500).json({
      success: false, message: error.name === "CastError" ? "Invalid event ID." : "Unable to save ticket settings.",
    });
  }
};

module.exports = { getTickets, updateTickets };
