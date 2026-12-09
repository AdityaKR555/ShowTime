const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

const errorHandler = (error, req, res, next) => {
  console.error(error);

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON body." });
  }

  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "A record with this value already exists." });
  }

  if (error.name === "ValidationError") {
    return res.status(400).json({ success: false, message: error.message });
  }

  return res.status(error.status || 500).json({
    success: false,
    message: error.status && error.status < 500 ? error.message : "Something went wrong.",
  });
};

module.exports = { notFound, errorHandler };
