import { members } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Entry } from "../types";

export async function getMembers(): Promise<Entry[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return members;
}

export async function getMemberById(id?: string): Promise<Entry | undefined> {
  if (!id) return undefined;
  const items = await getMembers();
  return items.find((item) => item.id === id);
}
