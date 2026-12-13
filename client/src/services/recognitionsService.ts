import { recognitions } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Recognition } from "../types";
import { resolveRecordMedia } from "./mediaService";

export async function getRecognitions(): Promise<Recognition[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return recognitions.map(resolveRecordMedia);
}

export async function getRecognitionById(id?: string): Promise<Recognition | undefined> {
  if (!id) return undefined;
  const items = await getRecognitions();
  return items.find((item) => item.id === id);
}
