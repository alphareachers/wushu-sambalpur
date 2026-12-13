import { gallery } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Entry } from "../types";

export async function getGalleryAlbums(): Promise<Entry[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return gallery;
}

export async function getGalleryAlbumById(id?: string): Promise<Entry | undefined> {
  if (!id) return undefined;
  const items = await getGalleryAlbums();
  return items.find((item) => item.id === id);
}
