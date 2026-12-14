import type { SiteImagesMap } from "../types";

export type PageBannerSpec = {
  id: string;
  bannerKey: keyof SiteImagesMap;
  lightBannerKey: keyof SiteImagesMap;
  backdropKey: keyof SiteImagesMap;
  subtitle: string;
};

export const pageBanners: Record<string, PageBannerSpec> = {
  about: {
    id: "banner-about",
    bannerKey: "dojo",
    lightBannerKey: "lightHero",
    backdropKey: "training",
    subtitle: "District governance, coaching standards, and athlete pathways across Sambalpur.",
  },
  wushu: {
    id: "banner-wushu",
    bannerKey: "taolu",
    lightBannerKey: "lightEnso",
    backdropKey: "traditional",
    subtitle: "Ancient Chinese martial roots, 4 core Wushu types, and India & Odisha’s rise.",
  },
  news: {
    id: "banner-news",
    bannerKey: "arena",
    lightBannerKey: "lightHero",
    backdropKey: "judges",
    subtitle: "Dispatches from the district mat, governance updates, and podium breakthroughs.",
  },
  events: {
    id: "banner-events",
    bannerKey: "camp",
    lightBannerKey: "lightWave",
    backdropKey: "training",
    subtitle: "Conditioning camps, referee clinics, and sanctioned district tournaments.",
  },
  gallery: {
    id: "banner-gallery",
    bannerKey: "traditional",
    lightBannerKey: "lightEnso",
    backdropKey: "taolu",
    subtitle: "Forms in flight, camp conditioning, and moments across Sambalpur mats.",
  },
  achievements: {
    id: "banner-achievements",
    bannerKey: "arena",
    lightBannerKey: "lightHero",
    backdropKey: "taolu",
    subtitle: "Precision in motion. Victory in the making.",
  },
  dojos: {
    id: "banner-dojos",
    bannerKey: "dojo",
    lightBannerKey: "lightEnso",
    backdropKey: "camp",
    subtitle: "Affiliated training halls building tomorrow’s Sanda and Taolu competitors.",
  },
  members: {
    id: "banner-members",
    bannerKey: "training",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "The elected executive leadership and technical directors guiding Sambalpur Wushu.",
  },
  recognitions: {
    id: "banner-recognitions",
    bannerKey: "judges",
    lightBannerKey: "lightWave",
    backdropKey: "training",
    subtitle: "Official state, national, and Olympic-affiliated sports governance connections.",
  },
  testimonials: {
    id: "banner-testimonials",
    bannerKey: "training",
    lightBannerKey: "lightWave",
    backdropKey: "camp",
    subtitle: "Voices of athletes, parents, and coaches from Sambalpur Wushu dojos.",
  },
  faqs: {
    id: "banner-faqs",
    bannerKey: "taolu",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "Essential guidance for new athletes, parents, coaches, and district camps.",
  },
  contact: {
    id: "banner-contact",
    bannerKey: "camp",
    lightBannerKey: "lightEnso",
    backdropKey: "arena",
    subtitle: "Connect with Sambalpur Wushu District Association for camps, dojos, and trials.",
  },
  login: {
    id: "banner-login",
    bannerKey: "judges",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "Role-selected portal access for the Sambalpur Wushu District Association.",
  },
  admin: {
    id: "banner-admin",
    bannerKey: "arena",
    lightBannerKey: "lightHero",
    backdropKey: "judges",
    subtitle: "Permission-checked workspace for District Administration.",
  },
};
