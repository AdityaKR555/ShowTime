const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const Organization = require("../models/Organization");
const Event = require("../models/Event");
const Registration = require("../models/Registration");

// The platform admin is configured with ADMIN_EMAIL and ADMIN_PASSWORD in .env
// (no admin table, so there is nothing to seed and nothing to leak from the database).
const safeEqual = (a, b) => {
  const left = crypto.createHash("sha256").update(String(a)).digest();
  const right = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(left, right);
};

const escapeRegex = (text) => String(text).trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pageParams = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  return { page, limit };
};

const adminLogin = (req, res) => {
  const { email, password } = req.body || {};
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    return res.status(503).json({ success: false, message: "Admin access is not configured on this server." });
  }
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ success: false, message: "Email and password are required." });
  }
  const valid = safeEqual(email.toLowerCase().trim(), adminEmail.toLowerCase().trim()) && safeEqual(password, adminPassword);
  if (!valid) return res.status(401).json({ success: false, message: "Invalid admin credentials." });

  const token = jwt.sign({ role: "admin", email: adminEmail }, process.env.JWT_SECRET, { expiresIn: "12h" });
  return res.json({ success: true, message: "Admin login successful.", token, admin: { email: adminEmail } });
};

const getPlatformStats = async (req, res) => {
  try {
    const [organizations, activeOrganizations, events, publishedEvents, takenDownEvents, registrations, checkedIn] = await Promise.all([
      Organization.countDocuments({}),
      Organization.countDocuments({ isActive: { $ne: false } }),
      Event.countDocuments({}),
      Event.countDocuments({ status: "published", takenDown: { $ne: true } }),
      Event.countDocuments({ takenDown: true }),
      Registration.countDocuments({ status: "confirmed" }),
      Registration.countDocuments({ status: "confirmed", checkedIn: true }),
    ]);
    return res.json({
      success: true,
      stats: { organizations, activeOrganizations, events, publishedEvents, takenDownEvents, registrations, checkedIn },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to load platform stats." });
  }
};

const listOrganizations = async (req, res) => {
  try {
    const { page, limit } = pageParams(req.query);
    const filter = {};
    if (req.query.search) {
      const search = escapeRegex(req.query.search);
      filter.$or = [{ name: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }];
    }
    if (req.query.active === "true") filter.isActive = { $ne: false };
    if (req.query.active === "false") filter.isActive = false;

    const [orgs, total] = await Promise.all([
      Organization.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Organization.countDocuments(filter),
    ]);

    const organizations = await Promise.all(orgs.map(async (org) => ({
      id: org._id,
      name: org.name,
      email: org.email,
      phone: org.phone,
      emailVerified: org.emailVerified !== false,
      isActive: org.isActive !== false,
      createdAt: org.createdAt,
      eventsCount: await Event.countDocuments({ organization: org._id }),
    })));

    return res.json({ success: true, organizations, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to load organizations." });
  }
};

const setOrganizationStatus = async (req, res) => {
  try {
    const { isActive } = req.body || {};
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ success: false, message: "isActive must be true or false." });
    }
    const organization = await Organization.findById(req.params.id);
    if (!organization) return res.status(404).json({ success: false, message: "Organization not found." });

    organization.isActive = isActive;
    await organization.save();
    return res.json({
      success: true,
      message: isActive ? "Organization activated." : "Organization deactivated.",
      organization: { id: organization._id, name: organization.name, isActive },
    });
  } catch (error) {
    const bad = error.name === "CastError";
    return res.status(bad ? 400 : 500).json({ success: false, message: bad ? "Invalid organization ID." : "Unable to update organization." });
  }
};

const listAllEvents = async (req, res) => {
  try {
    const { page, limit } = pageParams(req.query);
    const filter = {};
    if (["draft", "published", "cancelled"].includes(req.query.status)) filter.status = req.query.status;
    if (req.query.takenDown === "true") filter.takenDown = true;
    if (req.query.search) filter.name = { $regex: escapeRegex(req.query.search), $options: "i" };

    const [events, total] = await Promise.all([
      Event.find(filter).populate("organization", "name email").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Event.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      events: events.map((event) => ({
        id: event._id,
        name: event.name,
        slug: event.slug,
        status: event.status,
        date: event.date,
        registrationsCount: event.registrationsCount,
        takenDown: event.takenDown === true,
        takedownReason: event.takedownReason || "",
        organization: event.organization ? { id: event.organization._id, name: event.organization.name, email: event.organization.email } : null,
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to load events." });
  }
};

const setEventTakedown = async (req, res) => {
  try {
    const { takenDown, reason } = req.body || {};
    if (typeof takenDown !== "boolean") {
      return res.status(400).json({ success: false, message: "takenDown must be true or false." });
    }
    if (reason !== undefined && (typeof reason !== "string" || reason.length > 300)) {
      return res.status(400).json({ success: false, message: "Reason must be under 300 characters." });
    }
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });

    event.takenDown = takenDown;
    event.takedownReason = takenDown ? String(reason || "").trim() : "";
    await event.save();
    return res.json({
      success: true,
      message: takenDown ? "Event taken down." : "Event restored.",
      event: { id: event._id, name: event.name, takenDown: event.takenDown, takedownReason: event.takedownReason },
    });
  } catch (error) {
    const bad = error.name === "CastError";
    return res.status(bad ? 400 : 500).json({ success: false, message: bad ? "Invalid event ID." : "Unable to update event." });
  }
};

module.exports = { adminLogin, getPlatformStats, listOrganizations, setOrganizationStatus, listAllEvents, setEventTakedown };
