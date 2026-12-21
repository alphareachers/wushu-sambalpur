import mongoose from "mongoose";

const enquirySchema = new mongoose.Schema(
  {
    senderName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, default: "", trim: true, lowercase: true, maxlength: 120 },
    topic: { type: String, required: true, trim: true, maxlength: 80 },
    dojoDetails: { type: String, default: "", trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    consentAccepted: { type: Boolean, default: true },
    consentTimestamp: { type: Date },
    status: {
      type: String,
      enum: ["new", "in_review", "resolved"],
      default: "new",
      index: true,
    },
    notes: { type: String, default: "", trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

export const EnquiryModel = mongoose.models.Enquiry || mongoose.model("Enquiry", enquirySchema);
