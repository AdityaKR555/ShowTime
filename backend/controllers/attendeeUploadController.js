const Event = require("../models/Event");
const cloudinary = require("../config/cloudinary");

// Checks the real file signature, not just the mime type the browser sent.
const looksValid = (buffer) => {
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  const isPdf = buffer.toString("ascii", 0, 5) === "%PDF-";
  return isJpeg || isPng || isWebp || isPdf;
};

// POST /api/public/events/:slug/upload  (multipart, field name "file")
const uploadAttendeeFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "Please choose a file." });
    if (!looksValid(req.file.buffer)) {
      return res.status(400).json({ success: false, message: "The uploaded file is not a supported image or PDF." });
    }

    const event = await Event.findOne({ slug: req.params.slug, status: "published", takenDown: { $ne: true } });
    if (!event) return res.status(404).json({ success: false, message: "Event not found." });
    // Only events that actually ask for a file can receive uploads.
    if (!event.registrationFields.some((field) => field.type === "file")) {
      return res.status(400).json({ success: false, message: "This event does not accept file uploads." });
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `showtime/attendees/${event._id}`, resource_type: "auto" },
        (error, uploaded) => (error ? reject(error) : resolve(uploaded)),
      );
      stream.end(req.file.buffer);
    });

    return res.status(201).json({
      success: true,
      message: "File uploaded successfully.",
      file: { url: result.secure_url, name: req.file.originalname.slice(0, 100) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "File upload failed." });
  }
};

module.exports = { uploadAttendeeFile };
