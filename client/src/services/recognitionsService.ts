import { recognitions } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Entry } from "../types";

export async function getRecognitions(): Promise<Entry[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return recognitions;
}

export async function getRecognitionById(id?: string): Promise<Entry | undefined> {
  if (!id) return undefined;
  const items = await getRecognitions();
  return items.find((item) => item.id === id);
}
