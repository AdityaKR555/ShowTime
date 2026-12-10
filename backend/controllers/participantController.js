const Registration = require("../models/Registration");

const mongoose = require("mongoose");

// Filters shared by the list and the CSV export, so both always agree.
// Throws a message string when a filter value is invalid.
const buildFilter = (req, { includeSearch }) => {
  const filter = { organization: req.organization._id };
  const q = req.query;

  if (q.eventId) filter.event = q.eventId;
  if (["confirmed", "cancelled"].includes(q.status)) filter.status = q.status;

  if (q.ticketCategory) {
    if (!mongoose.isValidObjectId(q.ticketCategory)) throw new Error("Invalid ticket category.");
    filter.ticketCategory = q.ticketCategory;
  }

  // dateFrom / dateTo are YYYY-MM-DD; dateTo includes the whole day.
  const range = {};
  if (q.dateFrom) {
    const from = new Date(`${q.dateFrom}T00:00:00.000Z`);
    if (Number.isNaN(from.getTime())) throw new Error("Invalid dateFrom.");
    range.$gte = from;
  }
  if (q.dateTo) {
    const to = new Date(`${q.dateTo}T23:59:59.999Z`);
    if (Number.isNaN(to.getTime())) throw new Error("Invalid dateTo.");
    range.$lte = to;
  }
  if (range.$gte || range.$lte) filter.createdAt = range;

  if (includeSearch) {
    if (q.checkedIn === "true") filter.checkedIn = true;
    if (q.checkedIn === "false") filter.checkedIn = false;

    if (q.search) {
      const search = String(q.search).trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { attendeeName: { $regex: search, $options: "i" } },
        { attendeeEmail: { $regex: search, $options: "i" } },
        { attendeePhone: { $regex: search, $options: "i" } },
        { registrationCode: { $regex: search, $options: "i" } },
      ];
    }
  }
  return filter;
};

const listParticipants = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const filter = buildFilter(req, { includeSearch: true });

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
    return res.status(400).json({ success: false, message: error.message?.startsWith("Invalid") ? error.message : "Unable to load participants. Check your filters." });
  }
};

const exportParticipants = async (req, res) => {
  try {
    const filter = buildFilter(req, { includeSearch: false });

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
    const bad = error.message?.startsWith("Invalid");
    return res.status(bad ? 400 : 500).json({ success: false, message: bad ? error.message : "Unable to export participants." });
  }
};

module.exports = { listParticipants, exportParticipants };
