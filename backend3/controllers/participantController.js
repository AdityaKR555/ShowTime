const Registration = require("../models/Registration");

const listParticipants = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const filter = { organization: req.organization._id };

    if (req.query.eventId) filter.event = req.query.eventId;
    if (["confirmed", "cancelled"].includes(req.query.status)) filter.status = req.query.status;
    if (req.query.checkedIn === "true") filter.checkedIn = true;
    if (req.query.checkedIn === "false") filter.checkedIn = false;

    if (req.query.search) {
      const search = req.query.search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { attendeeName: { $regex: search, $options: "i" } },
        { attendeeEmail: { $regex: search, $options: "i" } },
        { registrationCode: { $regex: search, $options: "i" } },
      ];
    }

    const [participants, total] = await Promise.all([
      Registration.find(filter)
        .populate("event", "name date slug")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Registration.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      participants,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: "Unable to load participants. Check your filters." });
  }
};

const exportParticipants = async (req, res) => {
  try {
    const filter = { organization: req.organization._id };
    if (req.query.eventId) filter.event = req.query.eventId;
    if (["confirmed", "cancelled"].includes(req.query.status)) filter.status = req.query.status;

    const participants = await Registration.find(filter)
      .populate("event", "name")
      .sort({ createdAt: -1 })
      .limit(10000)
      .lean();

    const escapeCsv = (value) => {
      let text = String(value ?? "");
      if (/^[=+\-@\t\r]/.test(text)) text = String.fromCharCode(39) + text;
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = [
      ["Registration ID", "Attendee", "Email", "Phone", "Event", "Ticket", "Status", "Checked In", "Registered At"],
      ...participants.map((item) => [
        item.registrationCode,
        item.attendeeName,
        item.attendeeEmail,
        item.attendeePhone,
        item.event?.name || "",
        item.ticketName,
        item.status,
        item.checkedIn ? "Yes" : "No",
        item.createdAt?.toISOString() || "",
      ]),
    ];

    const csv = "\uFEFF" + rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="showtime-participants.csv"');
    return res.send(csv);
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to export participants." });
  }
};

module.exports = { listParticipants, exportParticipants };
