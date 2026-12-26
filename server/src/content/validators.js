import { getCloudinaryEnv } from "../config/env.js";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_SCHEMES = new Set(["http:", "https:"]);
export const NOTICE_DISPLAY_MODES = new Set(["auto", "show", "hide"]);

export function normalizeNoticeDisplay(raw) {
  return typeof raw === "string" && NOTICE_DISPLAY_MODES.has(raw) ? raw : "auto";
}

export const SECTION_PERMISSIONS = {
  news: {
    view: "news.view",
    create: "news.create",
    edit: "news.edit",
    publish: "news.publish",
    unpublish: "news.unpublish",
    hide: "news.unpublish",
    delete: "news.delete",
  },
  events: {
    view: "events.view",
    create: "events.create",
    edit: "events.edit",
    publish: "events.publish",
    unpublish: "events.unpublish",
    hide: "events.unpublish",
    delete: "events.delete",
  },
  gallery: {
    view: "gallery.view",
    create: "gallery.upload_images",
    createVideo: "gallery.upload_videos",
    edit: "gallery.edit",
    hide: "gallery.edit",
    delete: "gallery.delete",
  },
  dojos: {
    view: "dojos.view",
    create: "dojos.create",
    edit: "dojos.edit",
    hide: "dojos.edit",
    delete: "dojos.delete",
  },
  members: {
    view: "members.view",
    create: "members.create",
    edit: "members.edit",
    hide: "members.edit",
    delete: "members.delete",
  },
  recognitions: {
    view: "recognitions.view",
    create: "recognitions.create",
    edit: "recognitions.edit",
    hide: "recognitions.edit",
    delete: "recognitions.delete",
  },
  testimonials: {
    view: "testimonials.view",
    create: "testimonials.manage",
    edit: "testimonials.manage",
    hide: "testimonials.manage",
    delete: "testimonials.manage",
  },
  faqs: {
    view: "faqs.view",
    create: "faqs.manage",
    edit: "faqs.manage",
    hide: "faqs.manage",
    delete: "faqs.manage",
  },
};

export function cleanText(value, maxLen = 4000) {
  if (typeof value !== "string") return "";
  return [...value]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 10 || (code >= 32 && code !== 127);
    })
    .join("")
    .trim()
    .slice(0, maxLen);
}

export function isValidIsoDate(value) {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value.trim())) return false;
  const parsed = Date.parse(`${value.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed);
}

export function isSafeMediaOrLink(raw) {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("//")) return false;
  if (
    (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
    /^[a-z0-9/_-]+\.[a-z0-9]+$/i.test(trimmed)
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return SAFE_SCHEMES.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function makeRecordId(base) {
  const slug = cleanText(base, 60)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "item"}-${Date.now().toString(36)}`;
}

export function isCloudinaryMediaUrl(raw, kind = "photo", { allowVideoPoster = false } = {}) {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("//")) return false;

  if (/^https?:\/\//i.test(trimmed)) {
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      return false;
    }
    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") {
      return false;
    }
    const configuredCloud = getCloudinaryEnv().cloudName;
    const expectedSegment = kind === "video" ? "/video/upload/" : "/image/upload/";
    const matchesCloud = configuredCloud
      ? parsed.pathname.startsWith(`/${encodeURIComponent(configuredCloud)}/`)
      : /^\/[^/]+\//.test(parsed.pathname);
    if (!matchesCloud) return false;
    if (parsed.pathname.includes(expectedSegment)) return true;
    if (allowVideoPoster && kind === "photo" && parsed.pathname.includes("/video/upload/")) {
      return /\.(jpe?g|png|webp)$/i.test(parsed.pathname);
    }
    return false;
  }

  if (kind === "video") return false;
  return (
    ((trimmed.startsWith("/images/") && !trimmed.startsWith("//")) ||
      /^[a-z0-9/_-]+\.(webp|jpe?g|png|avif)$/i.test(trimmed)) &&
    !/\.\./.test(trimmed)
  );
}

function normalizeImage(raw, fallbackAlt, options = {}) {
  if (!raw || typeof raw !== "object") return undefined;
  const src = cleanText(raw.src, 500);
  if (!src) return undefined;
  const kind = raw.kind === "video" ? "video" : "photo";
  if (!isSafeMediaOrLink(src) || !isCloudinaryMediaUrl(src, kind, options)) {
    throw new Error(
      "Media URL must point to this association's Cloudinary storage or an approved local image asset.",
    );
  }
  return {
    src,
    alt: cleanText(raw.alt, 220) || fallbackAlt,
    kind,
  };
}

function normalizeNews(raw, id) {
  const title = cleanText(raw.title, 180);
  const date = cleanText(raw.date, 20);
  const summary = cleanText(raw.summary, 400);
  const body = cleanText(raw.body, 4000);
  if (!title || !summary) throw new Error("Title and summary are required.");
  if (!isValidIsoDate(date)) throw new Error("Date must be in YYYY-MM-DD format.");
  const image = normalizeImage(raw.image, title);
  const noticeDisplay = normalizeNoticeDisplay(raw.noticeDisplay);
  const medals = Array.isArray(raw.medals)
    ? raw.medals
        .map((m) => ({
          athlete: cleanText(m.athlete, 120),
          medal: ["Gold", "Silver", "Bronze"].includes(m.medal) ? m.medal : "Bronze",
          tier: ["International", "National", "State"].includes(m.tier) ? m.tier : "State",
          event: cleanText(m.event, 200),
          trainingCentre: cleanText(m.trainingCentre, 140),
          coach: cleanText(m.coach, 120),
          year: cleanText(m.year, 10) || date.slice(0, 4),
        }))
        .filter((m) => m.athlete)
    : undefined;
  return {
    id,
    title,
    date,
    summary,
    body: body || summary,
    ...(noticeDisplay !== "auto" ? { noticeDisplay } : {}),
    ...(image ? { image } : {}),
    ...(medals?.length ? { medals } : {}),
  };
}

export function computeEventStatus(event, todayIso = new Date().toISOString().slice(0, 10)) {
  const effectiveEnd = cleanText(event?.endDate, 20) || cleanText(event?.startDate, 20);
  if (!effectiveEnd) return "upcoming";
  return effectiveEnd >= todayIso ? "upcoming" : "past";
}

function normalizeEvent(raw, id) {
  const title = cleanText(raw.title, 180);
  const category = cleanText(raw.category, 60) || "Camps";
  const startDate = cleanText(raw.startDate, 20);
  const endDate = cleanText(raw.endDate, 20);
  const venue = cleanText(raw.venue, 180);
  const location = cleanText(raw.location, 180);
  const summary = cleanText(raw.summary, 400);
  const body = cleanText(raw.body, 4000);
  if (!title || !venue || !summary) throw new Error("Title, venue, and summary are required.");
  if (!isValidIsoDate(startDate)) throw new Error("Start date must be in YYYY-MM-DD format.");
  if (endDate && (!isValidIsoDate(endDate) || endDate < startDate)) {
    throw new Error("End date must be valid and on or after start date.");
  }
  const image = normalizeImage(raw.image, title);
  const noticeDisplay = normalizeNoticeDisplay(raw.noticeDisplay);
  return {
    id,
    title,
    category,
    registration: Boolean(raw.registration),
    startDate,
    ...(endDate ? { endDate } : {}),
    venue,
    ...(location ? { location } : {}),
    summary,
    body: body || summary,
    ...(noticeDisplay !== "auto" ? { noticeDisplay } : {}),
    ...(image ? { image } : {}),
  };
}

function normalizeGallery(raw, id) {
  const title = cleanText(raw.title, 180);
  const category = cleanText(raw.category, 60) || "Camps";
  const type = raw.type === "videos" ? "videos" : "photos";
  const date = cleanText(raw.date, 20);
  const summary = cleanText(raw.summary, 400);
  const eventId = cleanText(raw.eventId, 80);
  if (!title || !summary) throw new Error("Album title and summary are required.");
  if (!isValidIsoDate(date)) throw new Error("Date must be in YYYY-MM-DD format.");
  const image = normalizeImage(raw.image, title, { allowVideoPoster: type === "videos" }) || {
    src: "sections/camp.webp",
    alt: title,
    kind: "photo",
  };
  const rawMedia = Array.isArray(raw.media) ? raw.media : [];
  const media = rawMedia
    .map((m, idx) => {
      const src = cleanText(m.src, 500);
      if (!src) return null;
      const itemKind = m.kind === "video" || type === "videos" ? "video" : "photo";
      if (!isSafeMediaOrLink(src) || !isCloudinaryMediaUrl(src, itemKind))
        throw new Error(
          itemKind === "video"
            ? "Video links must use your Cloudinary /video/upload/ asset URL."
            : "Photo links must use your Cloudinary /image/upload/ asset URL or a valid local asset.",
        );
      return {
        id: cleanText(m.id, 100) || `${id}-item-${idx + 1}`,
        src,
        alt: cleanText(m.alt, 220) || title,
        kind: itemKind,
      };
    })
    .filter(Boolean);
  return {
    id,
    title,
    category,
    type,
    ...(eventId ? { eventId } : {}),
    date,
    image,
    media: media.length
      ? media
      : [{ id: `${id}-item-1`, ...image, kind: type === "videos" ? "video" : "photo" }],
    summary,
  };
}

function normalizeDojo(raw, id) {
  const title = cleanText(raw.title, 160);
  const locality = cleanText(raw.locality, 80);
  const location = cleanText(raw.location, 240);
  const instructor = cleanText(raw.instructor, 120);
  const contact = cleanText(raw.contact, 40);
  const training = cleanText(raw.training, 400);
  if (!title || !locality || !location || !instructor || !contact || !training) {
    throw new Error(
      "Dojo name, locality, address, instructor, contact, and schedule are required.",
    );
  }
  const image = normalizeImage(raw.image, title) || {
    src: "sections/dojo.webp",
    alt: title,
    kind: "photo",
  };
  return { id, title, locality, location, instructor, contact, training, image };
}

function normalizeMember(raw, id) {
  const title = cleanText(raw.title, 140);
  const designation = cleanText(raw.designation, 100);
  const reportsTo = cleanText(raw.reportsTo, 80);
  const bio = cleanText(raw.bio, 500);
  if (!title || !designation || !bio)
    throw new Error("Name, designation, and individual role bio are required.");
  if (reportsTo && reportsTo === id) throw new Error("A member cannot report to themselves.");
  const image = normalizeImage(raw.image, `${title} (${designation})`);
  if (image && image.kind !== "photo") {
    throw new Error("Member photo must be an image asset.");
  }
  return {
    id,
    title,
    designation,
    ...(reportsTo ? { reportsTo } : {}),
    bio,
    ...(image ? { image } : {}),
  };
}

function normalizeRecognition(raw, id) {
  const title = cleanText(raw.title, 180);
  const summary = cleanText(raw.summary, 400);
  const body = cleanText(raw.body, 3000);
  const documentUrl = cleanText(raw.documentUrl, 500);
  if (!title || !summary) throw new Error("Organisation title and summary are required.");
  if (documentUrl && !isSafeMediaOrLink(documentUrl))
    throw new Error("Document URL must be http/https or local path.");
  return { id, title, summary, body: body || summary, ...(documentUrl ? { documentUrl } : {}) };
}

function normalizeTestimonial(raw, id) {
  const quote = cleanText(raw.quote, 800);
  const author = cleanText(raw.author, 120);
  const role = cleanText(raw.role, 140);
  const tag = cleanText(raw.tag, 60);
  if (!quote || !author || !role || !tag)
    throw new Error("Quote, author, role, and tag are required.");
  return { id, quote, author, role, tag };
}

function normalizeFaq(raw, id) {
  const question = cleanText(raw.question, 300);
  const answer = cleanText(raw.answer, 2000);
  if (!question || !answer) throw new Error("Question and answer are required.");
  return { id, question, answer };
}

export function normalizeSectionPayload(section, raw, id) {
  const handlers = {
    news: normalizeNews,
    events: normalizeEvent,
    gallery: normalizeGallery,
    dojos: normalizeDojo,
    members: normalizeMember,
    recognitions: normalizeRecognition,
    testimonials: normalizeTestimonial,
    faqs: normalizeFaq,
  };
  const fn = handlers[section];
  if (!fn) throw new Error("Unsupported content section.");
  return fn(raw || {}, id);
}
