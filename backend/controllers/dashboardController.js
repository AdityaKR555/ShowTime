const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { countPerDay } = require("../utils/timeSeries");

const getDashboardStats = async (req, res) => {
  try {
    const organization = req.organization._id;

    const since = new Date(Date.now() - 30 * 86400000);
    const recentDates = await Registration.find({ organization, status: "confirmed", createdAt: { $gte: since } }).select("createdAt").lean();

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
        Event.find({ organization }).select("name status registrationsCount ticketCategories date").sort({ date: -1 }).limit(50),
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
      registrationsOverTime: countPerDay(recentDates.map((item) => item.createdAt), 30),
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
