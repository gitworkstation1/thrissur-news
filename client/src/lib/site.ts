// Central site settings. Set NEXT_PUBLIC_SITE_URL in your hosting env once you have a real domain.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://thrissur-news-tau.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "Fides News";
export const SITE_DESCRIPTION =
  "Your trusted source for hyper-local breaking news, politics, and live updates across Thrissur.";

// Shown whenever an article or ad has no image. Never use random stock photos for news.
export const PLACEHOLDER_IMAGE = "/placeholder.svg";

// Default share image. Replace with a proper 1200x630 branded banner when you have one.
export const DEFAULT_OG_IMAGE = "/fides-logo.png";

// AdSense is only switched on when a real publisher ID is configured.
export const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "";

// Same base-URL logic everywhere, so we never end up with /api/api.
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/api\/?$/, "")
  .replace(/\/$/, "");

// Your official social pages. Fill these in: a link left empty is simply not shown
// (before, the icons pointed at facebook.com / youtube.com home pages or "#").
export const SOCIAL_LINKS = {
  whatsapp: "", // e.g. https://whatsapp.com/channel/XXXX
  youtube: "", // e.g. https://www.youtube.com/@fidesnews
  instagram: "",
  x: "",
  facebook: "",
  threads: "",
};
export const CONTACT_EMAIL = "networkcontactofficial@gmail.com";
