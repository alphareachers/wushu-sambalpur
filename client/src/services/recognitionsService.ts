import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Recognition } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { resolveRecordMedia } from "./mediaService";

const loadRecognitionsFallback =
  import.meta.env.DEV || import.meta.env.MODE === "test"
    ? () => import("../data/recognitions").then((m) => m.recognitions)
    : undefined;

export async function getRecognitions(): Promise<Recognition[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const items = await fetchPublicSectionWithFallback("recognitions", loadRecognitionsFallback);
  return items.map(resolveRecordMedia);
}

export async function getRecognitionById(id?: string): Promise<Recognition | undefined> {
  if (!id) return undefined;
  const items = await getRecognitions();
  return items.find((item) => item.id === id);
}
