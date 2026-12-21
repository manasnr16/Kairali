// Business contact details and social accounts, in one place.
//
// PLACEHOLDERS: an empty string means the business owner has not confirmed the
// value yet. Anything empty is hidden on the site instead of linking nowhere,
// and appears everywhere as soon as it is filled in here.
export const siteConfig = {
  phone: "+91 63629 46419",
  email: "help@kairalimatchmakers.com",
  address: "Kochi, Kerala, India",

  // TODO(owner): number registered on WhatsApp, with country code,
  // e.g. "+91 98765 43210". Not assumed to be the same as `phone`.
  whatsapp: "",

  // TODO(owner): full https:// URLs of the official pages.
  facebook: "",
  twitter: "",
};

export const telLink = (phone = siteConfig.phone) => `tel:${phone.replace(/[^\d+]/g, "")}`;
export const mailLink = (email = siteConfig.email) => `mailto:${email}`;

// wa.me expects digits only. Returns "" when no number is configured.
export const whatsappLink = (number = siteConfig.whatsapp) => {
  const digits = number.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "";
};
