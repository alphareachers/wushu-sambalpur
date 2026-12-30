import mongoose from "mongoose";

const siteSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 60 },
    tickerEnabled: { type: Boolean, default: true },
    tickerLabel: { type: String, default: "Updates", trim: true, maxlength: 40 },
    sponsorBarEnabled: { type: Boolean, default: true },
    sponsorPages: { type: [String], default: () => ["home"] },
    contactPhone: { type: String, default: "+91 00000 00000", trim: true, maxlength: 30 },
    contactEmail: {
      type: String,
      default: "sambalpurwushu@gmail.com",
      trim: true,
      maxlength: 120,
    },
    officeAddress: {
      type: String,
      default: "District Wushu Training Hall, Kacheri Road, Sambalpur, Odisha (Sample)",
      trim: true,
      maxlength: 240,
    },
  },
  { timestamps: true },
);

siteSettingSchema.index({ key: 1 }, { unique: true });

export const SiteSettingModel =
  mongoose.models.SiteSetting || mongoose.model("SiteSetting", siteSettingSchema);
