// Shared defaults, section metadata, and publish-readiness validation for
// the sectioned profile form (admin create/edit + member self-edit). Keeping
// this in one place means AdminAddProfilePage, AdminEditProfilePage and
// EditBiodata can never drift out of sync on what a "complete" profile means.

export const SECTIONS = [
  { key: "personal", label: "Personal Details" },
  { key: "education", label: "Education & Career" },
  { key: "location", label: "Location & Preferences" },
  { key: "photos", label: "Photos & Publishing" },
];

export const DEFAULT_VALUES = {
  images: [],
  biodataType: "",
  name: "",
  mobile: "",
  email: "",
  dob: "",
  age: "",
  heightFeet: "",
  heightInches: "",
  height: "",
  weight: "",
  maritalStatus: "",
  motherTongue: "",
  religion: "",
  community: "",
  race: "",
  fatherName: "",
  motherName: "",
  qualification: "",
  specialization: "",
  occupationCategory: "",
  occupation: "",
  employer: "",
  industry: "",
  employmentCountry: "",
  annualIncome: "",
  incomeCurrency: "",
  nativeCountry: "",
  nativeState: "",
  nativeDistrict: "",
  nativeCity: "",
  currentCountry: "",
  currentState: "",
  currentDistrict: "",
  currentCity: "",
  residenceClassification: "",
  preferredAgeMin: "",
  preferredAgeMax: "",
  preferredCountries: [],
  preferredEducation: "",
  preferredOccupation: "",
  preferredMaritalStatus: "",
};

// Mirrors PUBLISH_REQUIRED in backend/utils/profileData.js. A draft only needs
// biodataType/name/mobile/email, which are additionally plain RHF `required`
// fields so they're enforced even while drafting.
export const PUBLISH_REQUIRED_FIELDS = [
  { field: "biodataType", label: "Biodata Type", section: "personal" },
  { field: "name", label: "Full Name", section: "personal" },
  { field: "mobile", label: "Mobile Number", section: "personal" },
  { field: "email", label: "Contact Email", section: "personal" },
  { field: "dob", label: "Date of Birth", section: "personal" },
  { field: "height", label: "Height", section: "personal" },
  { field: "occupation", label: "Profession", section: "education" },
  { field: "fatherName", label: "Father's Name", section: "personal" },
  { field: "motherName", label: "Mother's Name", section: "personal" },
  { field: "nativeCountry", label: "Native Country", section: "location" },
  { field: "currentCountry", label: "Current Country of Residence", section: "location" },
  { field: "preferredAgeMin", label: "Minimum Preferred Age", section: "location" },
  { field: "preferredAgeMax", label: "Maximum Preferred Age", section: "location" },
];

export function computeAge(dob) {
  if (!dob) return "";
  // "YYYY-MM-DD" alone is parsed as UTC, which shifts the birthday by a day in
  // timezones behind UTC; adding a time makes it local.
  const birth = new Date(/^\d{4}-\d{2}-\d{2}$/.test(dob) ? `${dob}T00:00:00` : dob);
  if (Number.isNaN(birth.getTime()) || birth > new Date()) return "";
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export const composeHeight = (feet, inches) =>
  feet !== "" && feet != null && inches !== "" && inches != null ? `${feet} ft ${inches} in` : "";

// Best-effort: only the new "5 ft 8 in" format round-trips into the
// feet/inches selectors; legacy range strings (e.g. "5'6\" - 5'9\"") are left
// as free text in `height` and simply aren't touched unless the admin
// re-picks feet/inches.
export function parseHeight(height) {
  const match = /^(\d+)\s*ft\s*(\d+)\s*in$/i.exec(String(height || "").trim());
  return match ? { feet: match[1], inches: match[2] } : { feet: "", inches: "" };
}

// Returns a list of { field, label, section } for every publish-required
// field that's currently empty, plus the image-count rule. Used by both the
// Publish button (to block submission) and FormValidationSummary (to show
// what's missing).
// Maps a stored biodata document (from the API) onto the form's default
// shape — fills heightFeet/heightInches when the stored height is already in
// the new "X ft Y in" format (older range-string profiles just keep showing
// their legacy height text until an admin re-picks feet/inches), and falls
// back to the legacy expectedPartnerAge for preferredAgeMin when a profile
// predates the min/max split.
export function biodataToFormValues(biodata) {
  const { feet, inches } = parseHeight(biodata.height);
  return {
    ...DEFAULT_VALUES,
    ...biodata,
    heightFeet: feet,
    heightInches: inches,
    preferredAgeMin: biodata.preferredAgeMin ?? biodata.expectedPartnerAge ?? "",
    preferredAgeMax: biodata.preferredAgeMax ?? biodata.expectedPartnerAge ?? "",
    preferredCountries: biodata.preferredCountries || [],
    images: biodata.images?.length ? biodata.images : biodata.profileImage ? [biodata.profileImage] : [],
  };
}

export function getPublishErrors(values) {
  const missing = PUBLISH_REQUIRED_FIELDS.filter(({ field }) => {
    const v = values[field];
    return v === undefined || v === null || String(v).trim() === "";
  });

  const errors = missing.map((m) => ({ ...m, message: `${m.label} is required to publish.` }));

  if (values.preferredAgeMin && values.preferredAgeMax && Number(values.preferredAgeMin) > Number(values.preferredAgeMax)) {
    errors.push({
      field: "preferredAgeMin",
      label: "Preferred Age",
      section: "location",
      message: "Minimum preferred age cannot be greater than the maximum.",
    });
  }

  const age = computeAge(values.dob);
  if (age !== "" && age < 18) {
    errors.push({
      field: "dob",
      label: "Date of Birth",
      section: "personal",
      message: "Members must be 18 or above.",
    });
  }

  if (values.annualIncome && !values.incomeCurrency) {
    errors.push({
      field: "incomeCurrency",
      label: "Income Currency",
      section: "education",
      message: "Please select the currency of the annual income.",
    });
  }

  const imageCount = (values.images || []).length;
  if (imageCount < 1) {
    errors.push({
      field: "images",
      label: "Profile Images",
      section: "photos",
      message: "At least one photo is required to publish.",
    });
  }

  return errors;
}
