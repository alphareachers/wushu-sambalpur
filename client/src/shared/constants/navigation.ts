import { env } from "../../config/env";
import { siteImages } from "../../data";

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
};

export const navLinks = [
  ["home"],
  ["about"],
  ["news"],
  ["events"],
  ["gallery"],
  ["achievements"],
  ["dojos"],
  [
    "More",
    "Association Members Info|members",
    "Recognitions of the Association|recognitions",
    "Our Testimonials|testimonials",
    "FAQs|faqs",
  ],
  ["contact"],
];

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

export const pageMedia: Record<string, { banner: string; backdrop: string; subtitle: string }> = {
  about: {
    banner: siteImages.dojo,
    backdrop: siteImages.training,
    subtitle: "District governance, coaching standards, and athlete pathways across Sambalpur.",
  },
  wushu: {
    banner: siteImages.taolu,
    backdrop: siteImages.traditional,
    subtitle: "Ancient Chinese martial roots, 4 core Wushu types, and India & Odisha’s rise.",
  },
  news: {
    banner: siteImages.arena,
    backdrop: siteImages.judges,
    subtitle: "Dispatches from the district mat, governance updates, and podium breakthroughs.",
  },
  events: {
    banner: siteImages.camp,
    backdrop: siteImages.training,
    subtitle: "Conditioning camps, referee clinics, and sanctioned district tournaments.",
  },
  gallery: {
    banner: siteImages.traditional,
    backdrop: siteImages.taolu,
    subtitle: "Forms in flight, camp conditioning, and moments across Sambalpur mats.",
  },
  achievements: {
    banner: siteImages.arena,
    backdrop: siteImages.taolu,
    subtitle: "Precision in motion. Victory in the making.",
  },
  dojos: {
    banner: siteImages.dojo,
    backdrop: siteImages.camp,
    subtitle: "Affiliated training halls building tomorrow’s Sanda and Taolu competitors.",
  },
  members: {
    banner: siteImages.training,
    backdrop: siteImages.dojo,
    subtitle: "The elected executive leadership and technical directors guiding Sambalpur Wushu.",
  },
  recognitions: {
    banner: siteImages.judges,
    backdrop: siteImages.training,
    subtitle: "Official state, national, and Olympic-affiliated sports governance connections.",
  },
  testimonials: {
    banner: siteImages.training,
    backdrop: siteImages.camp,
    subtitle: "Voices of athletes, parents, and coaches from Sambalpur Wushu dojos.",
  },
  faqs: {
    banner: siteImages.taolu,
    backdrop: siteImages.dojo,
    subtitle: "Essential guidance for new athletes, parents, coaches, and district camps.",
  },
  contact: {
    banner: siteImages.camp,
    backdrop: siteImages.arena,
    subtitle: "Connect with Sambalpur Wushu District Association for camps, dojos, and trials.",
  },
};
