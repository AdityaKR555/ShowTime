const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true, index: true },
  organization: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
  ticketCategory: { type: mongoose.Schema.Types.ObjectId, required: true },
  ticketName: { type: String, required: true },
  registrationCode: { type: String, required: true, unique: true, index: true },
  attendeeName: { type: String, required: true, trim: true },
  attendeeEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
  attendeePhone: { type: String, default: "" },
  answers: { type: mongoose.Schema.Types.Mixed, default: {} },
  formSnapshot: { type: [mongoose.Schema.Types.Mixed], default: [] },
  status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed", index: true },
  checkedIn: { type: Boolean, default: false },
  checkedInAt: Date,
}, { timestamps: true });

registrationSchema.index({ event: 1, createdAt: -1 });
registrationSchema.index({ event: 1, attendeeEmail: 1 }, { unique: true, partialFilterExpression: { status: "confirmed" } });

module.exports = mongoose.model("Registration", registrationSchema);
