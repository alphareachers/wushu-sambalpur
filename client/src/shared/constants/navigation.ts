import { env } from "../../config/env";

export const siteName = env.appName;

export const pageTitles: Record<string, string> = {
  home: "Home",
  about: "About Us",
  wushu: "About Wushu",
  news: "News",
  events: "Camps & Events",
  gallery: "Gallery",
  achievements: "Achievements",
  dojos: "Explore Dojos",
  members: "Association Members Info",
  recognitions: "Recognitions of the Association",
  testimonials: "Our Testimonials",
  faqs: "FAQs",
  contact: "Contact Us",
  privacy: "Privacy Policy",
  login: "Login",
  admin: "Admin Workspace",
};

export const navLinks = [
  ["home"],
  ["about"],
  ["news"],
  ["events"],
  ["gallery"],
  ["dojos"],
  [
    "More",
    "Achievements|achievements",
    "Association Members Info|members",
    "Recognitions of the Association|recognitions",
    "Our Testimonials|testimonials",
    "FAQs|faqs",
  ],
  ["contact"],
];

export const SPONSOR_PAGE_KEYS = [
  "home",
  "about",
  "wushu",
  "news",
  "events",
  "gallery",
  "achievements",
  "dojos",
  "members",
  "recognitions",
  "testimonials",
  "faqs",
  "contact",
  "privacy",
] as const;

export type SponsorPageKey = (typeof SPONSOR_PAGE_KEYS)[number];

export const sponsorPageOptions = SPONSOR_PAGE_KEYS.map((key) => ({
  key,
  label: pageTitles[key],
}));

export const homeSections = [
  { id: "home-hero", label: "Hero" },
  { id: "home-wushu", label: "About Wushu" },
  { id: "home-about", label: "About Us" },
  { id: "home-members", label: "Association Members" },
  { id: "home-news", label: "News" },
  { id: "home-events", label: "Camps & Events" },
  { id: "home-gallery", label: "Gallery" },
  { id: "home-dojos", label: "Explore Dojos" },
  { id: "home-achievements", label: "Achievements" },
  { id: "home-recognitions", label: "Recognitions" },
  { id: "home-testimonials", label: "Our Testimonials" },
  { id: "home-faqs", label: "FAQs" },
  { id: "home-contact", label: "Contact Us" },
];
