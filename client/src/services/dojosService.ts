import { dojos } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Entry } from "../types";

export async function getDojos(): Promise<Entry[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return dojos;
}

export async function getDojoById(id?: string): Promise<Entry | undefined> {
  if (!id) return undefined;
  const items = await getDojos();
  return items.find((item) => item.id === id);
}
