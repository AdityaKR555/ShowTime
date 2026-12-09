const Event = require("../models/Event");
const Registration = require("../models/Registration");

const getDashboardStats = async (req, res) => {
  try {
    const organization = req.organization._id;

    const [totalEvents, publishedEvents, totalRegistrations, confirmedRegistrations, checkedIn, recentRegistrations, eventStats] =
      await Promise.all([
        Event.countDocuments({ organization }),
        Event.countDocuments({ organization, status: "published" }),
        Registration.countDocuments({ organization }),
        Registration.countDocuments({ organization, status: "confirmed" }),
        Registration.countDocuments({ organization, status: "confirmed", checkedIn: true }),
        Registration.find({ organization })
          .populate("event", "name")
          .sort({ createdAt: -1 })
          .limit(5)
          .select("registrationCode attendeeName attendeeEmail ticketName status createdAt event"),
        Event.find({ organization }).select("name status registrationsCount ticketCategories date").sort({ createdAt: -1 }).limit(10),
      ]);

    return res.json({
      success: true,
      stats: {
        totalEvents,
        publishedEvents,
        draftEvents: totalEvents - publishedEvents,
        totalRegistrations,
        confirmedRegistrations,
        checkedIn,
        attendanceRate: confirmedRegistrations
          ? Math.round((checkedIn / confirmedRegistrations) * 100)
          : 0,
      },
      recentRegistrations,
      events: eventStats.map((event) => ({
        id: event._id,
        name: event.name,
        status: event.status,
        date: event.date,
        registrations: event.registrationsCount,
        capacity: event.ticketCategories.reduce((sum, ticket) => sum + ticket.quantity, 0),
      })),
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return res.status(500).json({ success: false, message: "Unable to load dashboard." });
  }
};

module.exports = { getDashboardStats };
