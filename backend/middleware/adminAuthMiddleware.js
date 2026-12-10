const jwt = require("jsonwebtoken");

// Admin tokens carry { role: "admin" }. Organization tokens never do, so they are rejected here.
const adminProtect = (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
    if (!token) return res.status(401).json({ success: false, message: "Admin login required." });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== "admin") {
      return res.status(403).json({ success: false, message: "Admin access only." });
    }
    req.admin = { email: decoded.email };
    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired admin token." });
  }
};

module.exports = { adminProtect };
