// Turns a typed mobile number into international (E.164) form, or null when it
// cannot be one. Numbers without a country code are taken as Indian. Keep in
// sync with frontend/src/Utils/phone.js.
export const toE164 = (input) => {
  if (typeof input !== "string") return null;
  const raw = input.replace(/[\s\-().]/g, "");
  if (raw.startsWith("+")) return /^\+[1-9]\d{7,14}$/.test(raw) ? raw : null;
  const local = raw.replace(/^(?:0091|91(?=\d{10}$)|0(?=\d{10}$))/, "");
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
};

export const PHONE_TAKEN = "An account with this mobile number already exists";
export const PHONE_INVALID = "Please enter a valid mobile number";
