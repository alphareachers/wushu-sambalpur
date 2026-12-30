import {
  cleanText,
  isCloudinaryMediaUrl,
  isSafeMediaOrLink,
  isValidIsoDate,
  makeRecordId,
  normalizeNoticeDisplay,
  normalizeSectionWithSchema,
  NOTICE_DISPLAY_MODES,
  SECTION_PERMISSIONS,
} from "../schemas/index.js";

export {
  cleanText,
  isCloudinaryMediaUrl,
  isSafeMediaOrLink,
  isValidIsoDate,
  makeRecordId,
  normalizeNoticeDisplay,
  NOTICE_DISPLAY_MODES,
  SECTION_PERMISSIONS,
};

export function computeEventStatus(event, todayIso = new Date().toISOString().slice(0, 10)) {
  const effectiveEnd = cleanText(event?.endDate, 20) || cleanText(event?.startDate, 20);
  if (!effectiveEnd) return "upcoming";
  return effectiveEnd >= todayIso ? "upcoming" : "past";
}

export function normalizeSectionPayload(section, raw, id) {
  return normalizeSectionWithSchema(section, raw, id);
}
