import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Dojo } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { resolveRecordMedia } from "./mediaService";

const loadDojosFallback =
  import.meta.env.DEV || import.meta.env.MODE === "test"
    ? () => import("../data/dojos/dojos").then((m) => m.dojos)
    : undefined;

export async function getDojos(): Promise<Dojo[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const items = await fetchPublicSectionWithFallback("dojos", loadDojosFallback);
  return items.map(resolveRecordMedia);
}

export async function getDojoById(id?: string): Promise<Dojo | undefined> {
  if (!id) return undefined;
  const items = await getDojos();
  return items.find((item) => item.id === id);
}
