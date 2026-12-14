import { env } from "../../config/env";
import type { SiteImagesMap } from "../../types";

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

export const pageMediaSpecs: Record<
  string,
  {
    bannerKey: keyof SiteImagesMap;
    lightBannerKey: keyof SiteImagesMap;
    backdropKey: keyof SiteImagesMap;
    subtitle: string;
  }
> = {
  about: {
    bannerKey: "dojo",
    lightBannerKey: "lightHero",
    backdropKey: "training",
    subtitle: "District governance, coaching standards, and athlete pathways across Sambalpur.",
  },
  wushu: {
    bannerKey: "taolu",
    lightBannerKey: "lightEnso",
    backdropKey: "traditional",
    subtitle: "Ancient Chinese martial roots, 4 core Wushu types, and India & Odisha’s rise.",
  },
  news: {
    bannerKey: "arena",
    lightBannerKey: "lightHero",
    backdropKey: "judges",
    subtitle: "Dispatches from the district mat, governance updates, and podium breakthroughs.",
  },
  events: {
    bannerKey: "camp",
    lightBannerKey: "lightWave",
    backdropKey: "training",
    subtitle: "Conditioning camps, referee clinics, and sanctioned district tournaments.",
  },
  gallery: {
    bannerKey: "traditional",
    lightBannerKey: "lightEnso",
    backdropKey: "taolu",
    subtitle: "Forms in flight, camp conditioning, and moments across Sambalpur mats.",
  },
  achievements: {
    bannerKey: "arena",
    lightBannerKey: "lightHero",
    backdropKey: "taolu",
    subtitle: "Precision in motion. Victory in the making.",
  },
  dojos: {
    bannerKey: "dojo",
    lightBannerKey: "lightEnso",
    backdropKey: "camp",
    subtitle: "Affiliated training halls building tomorrow’s Sanda and Taolu competitors.",
  },
  members: {
    bannerKey: "training",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "The elected executive leadership and technical directors guiding Sambalpur Wushu.",
  },
  recognitions: {
    bannerKey: "judges",
    lightBannerKey: "lightWave",
    backdropKey: "training",
    subtitle: "Official state, national, and Olympic-affiliated sports governance connections.",
  },
  testimonials: {
    bannerKey: "training",
    lightBannerKey: "lightWave",
    backdropKey: "camp",
    subtitle: "Voices of athletes, parents, and coaches from Sambalpur Wushu dojos.",
  },
  faqs: {
    bannerKey: "taolu",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "Essential guidance for new athletes, parents, coaches, and district camps.",
  },
  contact: {
    bannerKey: "camp",
    lightBannerKey: "lightEnso",
    backdropKey: "arena",
    subtitle: "Connect with Sambalpur Wushu District Association for camps, dojos, and trials.",
  },
};
