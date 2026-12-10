const multer = require("multer");

// Used by attendees for "file" form fields: images and PDFs up to 5 MB.
const allowed = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    if (!allowed.includes(file.mimetype)) return cb(new Error("Only JPG, PNG, WEBP images or PDF files are allowed."));
    return cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

module.exports = upload;
