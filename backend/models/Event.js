const mongoose = require("mongoose");

const ticketCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, default: "", maxlength: 500 },
  price: { type: Number, default: 0, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  sold: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
});

const landingPageSectionSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ["hero", "about", "highlights", "schedule", "speakers", "sponsors", "venue", "faq", "contact"],
  },
  title: { type: String, default: "", maxlength: 150 },
  content: { type: mongoose.Schema.Types.Mixed, default: {} },
  order: { type: Number, default: 0 },
  isVisible: { type: Boolean, default: true },
});

const registrationFieldSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  type: {
    type: String,
    required: true,
    enum: ["text", "textarea", "email", "phone", "number", "dropdown", "radio", "checkbox", "date", "file"],
  },
  placeholder: { type: String, default: "" },
  required: { type: Boolean, default: false },
  options: { type: [String], default: [] },
  order: { type: Number, default: 0 },
  // Optional custom validation rules (which ones apply depends on the field type)
  minLength: { type: Number, default: null },
  maxLength: { type: Number, default: null },
  min: { type: Number, default: null },
  max: { type: Number, default: null },
});

const eventSchema = new mongoose.Schema({
  organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 150 },
  slug: { type: String, required: true, unique: true, lowercase: true, index: true },
  description: { type: String, required: true, maxlength: 5000 },
  category: { type: String, required: true, maxlength: 80 },
  date: { type: Date, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  mode: { type: String, enum: ["online", "offline"], required: true },
  venue: { type: String, default: "" },
  meetingLink: { type: String, default: "" },
  organizerName: { type: String, default: "" },
  contactEmail: { type: String, default: "" },
  contactPhone: { type: String, default: "" },
  banner: { type: String, default: "" },
  logo: { type: String, default: "" },
  images: { type: [String], default: [] },
  promoVideo: { type: String, default: "" },
  // Set by the platform admin; a taken-down event disappears from the public site.
  takenDown: { type: Boolean, default: false },
  takedownReason: { type: String, default: "" },
  status: { type: String, enum: ["draft", "published", "cancelled"], default: "draft" },
  registrationSettings: {
    isOpen: { type: Boolean, default: true },
    startDate: Date,
    endDate: Date,
    maxRegistrations: { type: Number, default: null, min: 1 },
  },
  registrationsCount: { type: Number, default: 0, min: 0 },
  ticketCategories: { type: [ticketCategorySchema], default: [] },
  landingPage: {
    template: { type: String, enum: ["modern", "minimal", "bold", "classic"], default: "modern" },
    theme: {
      primaryColor: { type: String, default: "#635BFF" },
      backgroundColor: { type: String, default: "#FFFFFF" },
      fontFamily: { type: String, default: "Inter" },
    },
    sections: { type: [landingPageSectionSchema], default: [] },
  },
  registrationFields: { type: [registrationFieldSchema], default: [] },
}, { timestamps: true });

eventSchema.index({ organization:  1, createdAt: -1 });

module.exports = mongoose.model("Event", eventSchema);
