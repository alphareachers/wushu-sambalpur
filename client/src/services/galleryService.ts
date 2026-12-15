import { gallery } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { GalleryAlbum } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { resolveRecordMedia } from "./mediaService";

export async function getGalleryAlbums(): Promise<GalleryAlbum[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const items = await fetchPublicSectionWithFallback("gallery", gallery);
  return items.map(resolveRecordMedia);
}

export async function getGalleryAlbumById(id?: string): Promise<GalleryAlbum | undefined> {
  if (!id) return undefined;
  const items = await getGalleryAlbums();
  return items.find((item) => item.id === id);
}
