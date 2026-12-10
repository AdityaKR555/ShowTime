const Event = require("../models/Event");
const cloudinary = require("../config/cloudinary");
const { validateLandingPage } = require("../utils/landingPageValidation");

const getOwnedEvent = async (eventId, organizationId) => {
  return Event.findOne({
    _id: eventId,
    organization: organizationId,
  });
};

// GET LANDING PAGE
const getLandingPage = async (req, res) => {
  try {
    const event = await getOwnedEvent(req.params.id, req.organization._id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      landingPage: event.landingPage,
    });
  } catch (error) {
    const invalidId = error.name === "CastError";

    return res.status(invalidId ? 400 : 500).json({
      success: false,
      message: invalidId ? "Invalid event ID." : error.message,
    });
  }
};

// SAVE LANDING PAGE
const saveLandingPage = async (req, res) => {
  try {
    const { landingPage } = req.body;

    const errors = validateLandingPage(landingPage);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        message: "Landing page validation failed.",
        errors,
      });
    }

    const event = await getOwnedEvent(req.params.id, req.organization._id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // Preserve existing section IDs when the client omits them.
    const existingSections = event.landingPage.sections;

    const sections =
      landingPage.sections === undefined
        ? existingSections
        : landingPage.sections.map((section) => {
            if (section._id) return section;

            return {
              ...section,
              _id: undefined,
            };
          });

    const nextLandingPage = {
      template: landingPage.template ?? event.landingPage.template ?? "modern",

      theme: {
        ...(event.landingPage.theme?.toObject?.() ||
          event.landingPage.theme ||
          {}),
        ...(landingPage.theme || {}),
      },

      sections: sections
        .map((section, index) => ({
          ...section,
          order: section.order ?? index,
        }))
        .sort((a, b) => a.order - b.order),
    };

    event.landingPage = nextLandingPage;

    await event.save();

    return res.status(200).json({
      success: true,
      message: "Landing page saved successfully.",
      landingPage: event.landingPage,
    });
  } catch (error) {
    const invalidId = error.name === "CastError";

    return res.status(invalidId ? 400 : 500).json({
      success: false,
      message: invalidId ? "Invalid event ID." : error.message,
    });
  }
};

// PREVIEW LANDING PAGE
const previewLandingPage = async (req, res) => {
  try {
    const event = await getOwnedEvent(req.params.id, req.organization._id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      preview: true,
      event: {
        name: event.name,
        description: event.description,
        category: event.category,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
        meetingLink: event.meetingLink,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
        contactPhone: event.contactPhone,
        banner: event.banner,
        logo: event.logo,
        images: event.images || [],
        promoVideo: event.promoVideo || "",
        landingPage: event.landingPage,
      },
    });
  } catch (error) {
    const invalidId = error.name === "CastError";

    return res.status(invalidId ? 400 : 500).json({
      success: false,
      message: invalidId ? "Invalid event ID." : error.message,
    });
  }
};

// UPLOAD LANDING PAGE IMAGE
const uploadLandingPageImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
    }

    const buffer = req.file.buffer;
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isWebp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
    const isAvif = buffer.toString("ascii", 4, 12).includes("ftyp") &&
      (buffer.toString("ascii", 8, 16).includes("avif") || buffer.toString("ascii", 8, 16).includes("avis"));

    if (!isJpeg && !isPng && !isWebp && !isAvif) {
      return res.status(400).json({
        success: false,
        message: "The uploaded file is not a supported image.",
      });
    }

    const event = await getOwnedEvent(req.params.id, req.organization._id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `showtime/events/${event._id}`,
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp", "avif"],
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        },
      );

      stream.end(req.file.buffer);
    });

    return res.status(201).json({
      success: true,
      message: "Image uploaded successfully.",
      image: {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Image upload failed.",
    });
  }
};

module.exports = {
  getLandingPage,
  saveLandingPage,
  previewLandingPage,
  uploadLandingPageImage,
};
