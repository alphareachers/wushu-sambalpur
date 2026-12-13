import { siteImages } from "../data";
import { pageMediaSpecs } from "../shared/constants/navigation";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { PageMediaItem, SiteImagesMap } from "../types";

export async function getSiteImages(): Promise<SiteImagesMap> {
  return siteImages;
}

export async function getPageMedia(page = "about"): Promise<PageMediaItem> {
  if (!hasPermission(visitorSubject, "public.view")) {
    return { banner: siteImages.dojo, backdrop: siteImages.training, subtitle: "" };
  }
  const spec = pageMediaSpecs[page] ?? pageMediaSpecs.about;
  return {
    banner: siteImages[spec.bannerKey],
    backdrop: siteImages[spec.backdropKey],
    subtitle: spec.subtitle,
  };
}
