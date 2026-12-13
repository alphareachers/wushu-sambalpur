import { members } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Member } from "../types";
import { resolveRecordMedia } from "./mediaService";

export async function getMembers(): Promise<Member[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return members.map(resolveRecordMedia);
}

export async function getMemberById(id?: string): Promise<Member | undefined> {
  if (!id) return undefined;
  const items = await getMembers();
  return items.find((item) => item.id === id);
}
