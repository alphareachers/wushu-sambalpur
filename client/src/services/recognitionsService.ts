import { recognitions } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Recognition } from "../types";

export async function getRecognitions(): Promise<Recognition[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return recognitions;
}

export async function getRecognitionById(id?: string): Promise<Recognition | undefined> {
  if (!id) return undefined;
  const items = await getRecognitions();
  return items.find((item) => item.id === id);
}
