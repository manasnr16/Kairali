// Turns what a member types into international (E.164) form, the way numbers
// are stored, or null when it cannot be a mobile number. Numbers without a
// country code are taken as Indian; members abroad type theirs with "+".
// Keep in sync with backend/utils/phone.js.
export const toE164 = (input) => {
  const raw = String(input ?? "").replace(/[\s\-().]/g, "");
  if (raw.startsWith("+")) return /^\+[1-9]\d{7,14}$/.test(raw) ? raw : null;
  const local = raw.replace(/^(?:0091|91(?=\d{10}$)|0(?=\d{10}$))/, "");
  return /^[6-9]\d{9}$/.test(local) ? `+91${local}` : null;
};

export const PHONE_FORMAT_HINT =
  "Enter a 10-digit Indian mobile number, or the full number with country code (e.g. +971...).";

// "+919876543210" -> "+91 98765 43210"; other countries are shown as stored.
export const formatPhone = (e164) =>
  /^\+91\d{10}$/.test(e164 || "") ? `+91 ${e164.slice(3, 8)} ${e164.slice(8)}` : e164 || "";
