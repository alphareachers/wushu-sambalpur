/** Configurable upper navbar updates ticker settings (toggles and label config). */
export const tickerSettings = {
  enabled: true,
  label: "Updates",
  extraItems: [] as string[],
};

/** Configurable home sponsors bar default visibility toggle. */
export const sponsorSettings = {
  enabled: true,
};

/** Configurable homepage preview item counts (adjustable without editing page JSX). */
export const homeDisplaySettings = {
  newsCount: 3,
  eventsCount: 3,
  galleryCount: 3,
};

/** Enquiry form validation lengths and submission cooldown limits. */
export const enquiryLimits = {
  cooldownMs: 8000,
  minNameLength: 2,
  maxNameLength: 100,
  maxEmailLength: 120,
  phoneCountryCode: "+91",
  phoneDigitsLength: 10,
  maxPhoneLength: 20,
  maxDojoLength: 140,
  maxMessageLength: 1500,
  minMessageLength: 10,
};
