/** The product's name and contact details, in one place. Change them here, not across the app. */
export const BRAND = {
  name: "Wish Well",
  tagline: "Make someone’s whole day.",
  description: "Birthday pages with a countdown, sealed wishes, photos and videos. Wishes stay sealed until the big day.",
  /** Public contact address for privacy and support questions (also the Google Branding support email). */
  contact: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
};
