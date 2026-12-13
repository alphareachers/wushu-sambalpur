import { dojos } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Dojo } from "../types";
import { resolveRecordMedia } from "./mediaService";

export async function getDojos(): Promise<Dojo[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return dojos.map(resolveRecordMedia);
}

export async function getDojoById(id?: string): Promise<Dojo | undefined> {
  if (!id) return undefined;
  const items = await getDojos();
  return items.find((item) => item.id === id);
}
