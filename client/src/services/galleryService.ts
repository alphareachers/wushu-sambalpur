import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { GalleryAlbum } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { resolveRecordMedia } from "./mediaService";

const loadGalleryFallback =
  import.meta.env.DEV || import.meta.env.MODE === "test"
    ? () => import("../data/gallery").then((m) => m.gallery)
    : undefined;

export async function getGalleryAlbums(): Promise<GalleryAlbum[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const items = await fetchPublicSectionWithFallback("gallery", loadGalleryFallback);
  return items.map(resolveRecordMedia);
}

export async function getGalleryAlbumById(id?: string): Promise<GalleryAlbum | undefined> {
  if (!id) return undefined;
  const items = await getGalleryAlbums();
  return items.find((item) => item.id === id);
}
