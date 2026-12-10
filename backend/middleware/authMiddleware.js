const jwt = require("jsonwebtoken");
const Organization = require("../models/Organization");

const protect = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : null;

    if (!token) {
      return res.status(401).json({ success: false, message: "Not authorized. Please login." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const organization = await Organization.findById(decoded.id);

    if (!organization) {
      return res.status(401).json({ success: false, message: "Organization not found." });
    }

    if (organization.isActive === false) {
      return res.status(403).json({ success: false, message: "This account has been deactivated. Please contact support." });
    }

    req.organization = organization;
    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired token." });
  }
};

module.exports = { protect };
