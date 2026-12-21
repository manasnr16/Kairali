// Testimonials on the homepage. Each entry carries everything that belongs to
// it, so a name, quote and photo can never drift apart.
//
// PHOTOS: a photo is shown only when `imageVerified` is true. Set that only
// after the customer has confirmed that the photo shows them and may be used.
// Until then the site shows their initials. Put the file in public/testimonials/
// (square, about 200x200 px), for example:
//
//   image: "/testimonials/anjali-menon.jpg", imageVerified: true,
//
// Never use stock photos or the site's decorative images (/img1.png etc.) here.
//
// TODO(owner): `contentVerified: false` means nobody has confirmed yet that the
// person, quote, location or wedding date is real. Confirm each one, or delete
// the entry. This flag is a record for the business and is not shown on the site.

// "Meaningful Connections Begin With Trust"
export const memberTestimonials = [
  {
    id: "anjali-menon",
    name: "ANJALI MENON",
    detail: "Kochi",
    quote: "Kairali Match Makers helped us find a genuine connection built on shared values and understanding.",
    image: null,
    imageVerified: false,
    contentVerified: false,
  },
  {
    id: "arun-nair",
    name: "ARUN NAIR",
    detail: "Dubai",
    quote: "Even while living abroad, I stayed connected to my roots and found someone who understood my background.",
    image: null,
    imageVerified: false,
    contentVerified: false,
  },
  {
    id: "meera-pillai",
    name: "MEERA PILLAI",
    detail: "Thrissur",
    quote: "The experience felt warm and respectful, much like being introduced through family.",
    image: null,
    imageVerified: false,
    contentVerified: false,
  },
  {
    id: "vishnu-kartha",
    name: "VISHNU KARTHA",
    detail: "Bengaluru",
    quote: "A thoughtful platform that made it easy to find someone who shares my values and outlook.",
    image: null,
    imageVerified: false,
    contentVerified: false,
  },
];

// "Malayalee Stories, New Beginnings"
export const coupleTestimonials = [
  {
    id: "devika-nandhu",
    name: "Devika & Nandhu",
    detail: "Married on 20 Feb 2024",
    quote: "Kairali Match Makers helped us find each other and made this journey truly memorable.",
    image: null,
    imageVerified: false,
    contentVerified: false,
  },
  {
    id: "maria-george",
    name: "Maria & George",
    detail: "Married on 12 Jan 2024",
    quote: "From our very first conversation, we knew this was the beginning of something beautiful.",
    image: null,
    imageVerified: false,
    contentVerified: false,
  },
  {
    id: "megha-vivek",
    name: "Megha & Vivek",
    detail: "Married on 08 Mar 2024",
    quote: "Kairali made it easy to connect with someone who truly understood our values and expectations.",
    image: null,
    imageVerified: false,
    contentVerified: false,
  },
];

// "ANJALI MENON" -> "AM", "Devika & Nandhu" -> "D&N"
export const getInitials = (name) => {
  const first = (text) => [...text.trim()][0]?.toUpperCase() ?? "";
  if (name.includes("&")) return name.split("&").map(first).filter(Boolean).slice(0, 2).join("&");
  const words = name.trim().split(/\s+/);
  return first(words[0]) + (words.length > 1 ? first(words.at(-1)) : "");
};
