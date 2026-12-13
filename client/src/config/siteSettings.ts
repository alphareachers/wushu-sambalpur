/** Configurable upper navbar updates ticker settings (toggles and label config). */
export const tickerSettings = {
  enabled: true,
  label: "Updates",
  extraItems: [] as string[],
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
  maxNameLength: 100,
  maxEmailLength: 120,
  maxPhoneLength: 20,
  maxDojoLength: 140,
  maxMessageLength: 1500,
  minMessageLength: 10,
};
