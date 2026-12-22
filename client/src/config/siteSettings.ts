/** Configurable upper navbar notice section settings (counts, toggle, label config). */
export const tickerSettings = {
  enabled: true,
  label: "Notices",
  defaultNewsCount: 3,
  defaultEventsCount: 3,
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

/** Admin session idle auto-logout threshold (30 minutes) and keep-alive ping interval. */
export const sessionSettings = {
  inactivityTimeoutMs: 30 * 60 * 1000,
  keepAliveIntervalMs: 4 * 60 * 1000,
  checkIntervalMs: 15 * 1000,
};
