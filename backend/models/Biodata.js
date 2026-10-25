import mongoose from "mongoose";

const biodataSchema = new mongoose.Schema(
  {
    bioId: { type: Number, required: true, unique: true },
    email: { type: String, required: true },
    biodataType: { type: String },
    name: { type: String },
    profileImage: { type: String },
    images: { type: [String], default: [] },
    mobile: { type: String },
    dob: { type: String },
    age: { type: Number },
    height: { type: String },
    weight: { type: String },
    occupation: { type: String },
    race: { type: String },
    fatherName: { type: String },
    motherName: { type: String },
    permanentDivision: { type: String },
    presentDivision: { type: String },
    expectedPartnerAge: { type: Number },

    // --- Personal (added fields; all optional, legacy docs omit them) ---
    maritalStatus: { type: String },
    motherTongue: { type: String },
    religion: { type: String },
    community: { type: String },

    // --- Education & Career ---
    qualification: { type: String },
    specialization: { type: String },
    occupationCategory: { type: String },
    employer: { type: String },
    industry: { type: String },
    employmentCountry: { type: String },
    annualIncome: { type: Number },
    incomeCurrency: { type: String },

    // --- International location (native vs current residence) ---
    nativeCountry: { type: String },
    nativeState: { type: String },
    nativeDistrict: { type: String },
    nativeCity: { type: String },
    currentCountry: { type: String },
    currentState: { type: String },
    currentDistrict: { type: String },
    currentCity: { type: String },
    residenceClassification: { type: String },

    // --- Partner preferences ---
    preferredAgeMin: { type: Number },
    preferredAgeMax: { type: Number },
    preferredCountries: { type: [String], default: [] },
    preferredEducation: { type: String },
    preferredOccupation: { type: String },
    preferredMaritalStatus: { type: String },

    // Moderation / lifecycle — controlled exclusively via /admin routes.
    // "draft": admin-only, never returned by any public route. "active":
    // visible everywhere (default for member self-submissions). "archived":
    // hidden from public search/detail but the owner keeps their account.
    // "blacklisted": hidden everywhere and flagged for policy violations.
    status: {
      type: String,
      enum: ["active", "draft", "archived", "blacklisted"],
      default: "active",
      index: true,
    },
    statusReason: { type: String, default: "" },
    statusUpdatedAt: { type: Date },
  },
  { timestamps: true, strict: false }
);

export default mongoose.model("Biodata", biodataSchema);
