import { env } from "../config/env";
import { siteImages } from "../data";
import { pageMediaSpecs } from "../shared/constants/navigation";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Media, PageMediaItem, SiteImagesMap } from "../types";

/**
 * Resolves a stored image filename (e.g. `"hero/sanda.webp"`) into a public URL
 * using `VITE_MEDIA_BASE_URL` (defaults to `"/images"`).
 */
export function getImageUrl(fileName: string): string {
  const trimmed = fileName.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const base = env.mediaBaseUrl.replace(/\/+$/, "");
  const cleanPath = trimmed.replace(/^\/+/, "");
  return `${base}/${cleanPath}`;
}

export function resolveMedia(media: Media): Media {
  return {
    ...media,
    src: getImageUrl(media.src),
  };
}

export function resolveRecordMedia<T extends { image?: Media; media?: Media[] }>(record: T): T {
  return {
    ...record,
    ...(record.image ? { image: resolveMedia(record.image) } : {}),
    ...(record.media ? { media: record.media.map(resolveMedia) } : {}),
  };
}

export async function getSiteImages(): Promise<SiteImagesMap> {
  return {
    sanda: getImageUrl(siteImages.sanda),
    training: getImageUrl(siteImages.training),
    taolu: getImageUrl(siteImages.taolu),
    traditional: getImageUrl(siteImages.traditional),
    dojo: getImageUrl(siteImages.dojo),
    arena: getImageUrl(siteImages.arena),
    judges: getImageUrl(siteImages.judges),
    camp: getImageUrl(siteImages.camp),
    lightHero: getImageUrl(siteImages.lightHero),
    lightWave: getImageUrl(siteImages.lightWave),
    lightEnso: getImageUrl(siteImages.lightEnso),
    wushuHeroGirl: getImageUrl(siteImages.wushuHeroGirl),
    wushuJianGirl: getImageUrl(siteImages.wushuJianGirl),
    wushuHighKick: getImageUrl(siteImages.wushuHighKick),
    wushuGroupFort: getImageUrl(siteImages.wushuGroupFort),
    wushuSpearLunge: getImageUrl(siteImages.wushuSpearLunge),
    wushuTeamMat: getImageUrl(siteImages.wushuTeamMat),
  };
}

export async function getPageMedia(page = "about"): Promise<PageMediaItem> {
  if (!hasPermission(visitorSubject, "public.view")) {
    return {
      banner: getImageUrl(siteImages.dojo),
      lightBanner: getImageUrl(siteImages.wushuTeamMat),
      lightAlign: "right",
      backdrop: getImageUrl(siteImages.training),
      lightBackdrop: getImageUrl(siteImages.lightWave),
      subtitle: "",
    };
  }
  const spec = pageMediaSpecs[page] ?? pageMediaSpecs.about;
  return {
    banner: getImageUrl(siteImages[spec.bannerKey]),
    lightBanner: getImageUrl(siteImages[spec.lightBannerKey]),
    lightAlign: spec.lightAlign,
    backdrop: getImageUrl(siteImages[spec.backdropKey]),
    lightBackdrop: getImageUrl(siteImages[spec.lightBackdropKey]),
    subtitle: spec.subtitle,
  };
}
