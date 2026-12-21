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
    subtitle: "Governance, coaching standards, and athlete development.",
  },
  wushu: {
    id: "banner-wushu",
    bannerKey: "taolu",
    lightBannerKey: "lightEnso",
    backdropKey: "traditional",
    subtitle: "Origins, core disciplines, and competitive Wushu in India.",
  },
  news: {
    id: "banner-news",
    bannerKey: "arena",
    lightBannerKey: "lightHero",
    backdropKey: "judges",
    subtitle: "Official announcements and championship updates.",
  },
  events: {
    id: "banner-events",
    bannerKey: "camp",
    lightBannerKey: "lightWave",
    backdropKey: "training",
    subtitle: "Conditioning camps, seminars, and sanctioned tournaments.",
  },
  gallery: {
    id: "banner-gallery",
    bannerKey: "traditional",
    lightBannerKey: "lightEnso",
    backdropKey: "taolu",
    subtitle: "Competition photography and highlight videos.",
  },
  achievements: {
    id: "banner-achievements",
    bannerKey: "arena",
    lightBannerKey: "lightHero",
    backdropKey: "taolu",
    subtitle: "International, national, and state podium honours.",
  },
  dojos: {
    id: "banner-dojos",
    bannerKey: "dojo",
    lightBannerKey: "lightEnso",
    backdropKey: "camp",
    subtitle: "Affiliated training centres across Sambalpur.",
  },
  members: {
    id: "banner-members",
    bannerKey: "training",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "Executive committee and technical leadership.",
  },
  recognitions: {
    id: "banner-recognitions",
    bannerKey: "judges",
    lightBannerKey: "lightWave",
    backdropKey: "training",
    subtitle: "Official state, national, and Olympic-affiliated governing bodies.",
  },
  testimonials: {
    id: "banner-testimonials",
    bannerKey: "training",
    lightBannerKey: "lightWave",
    backdropKey: "camp",
    subtitle: "From our athletes, parents, and coaches.",
  },
  faqs: {
    id: "banner-faqs",
    bannerKey: "taolu",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "Essential answers for athletes, parents, and coaches.",
  },
  contact: {
    id: "banner-contact",
    bannerKey: "camp",
    lightBannerKey: "lightEnso",
    backdropKey: "arena",
    subtitle: "Connect with Sambalpur Wushu District Association.",
  },
  privacy: {
    id: "banner-privacy",
    bannerKey: "judges",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "Personal data protection, consent, and minor athlete safeguards.",
  },
  login: {
    id: "banner-login",
    bannerKey: "judges",
    lightBannerKey: "lightWave",
    backdropKey: "dojo",
    subtitle: "",
  },
  admin: {
    id: "banner-admin",
    bannerKey: "arena",
    lightBannerKey: "lightHero",
    backdropKey: "judges",
    subtitle: "",
  },
};
