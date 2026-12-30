import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Member } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { resolveRecordMedia } from "./mediaService";

const loadMembersFallback =
  import.meta.env.DEV || import.meta.env.MODE === "test"
    ? () => import("../data/members").then((m) => m.members)
    : undefined;

export async function getMembers(): Promise<Member[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const items = await fetchPublicSectionWithFallback("members", loadMembersFallback);
  return items.map(resolveRecordMedia);
}

export async function getMemberById(id?: string): Promise<Member | undefined> {
  if (!id) return undefined;
  const items = await getMembers();
  return items.find((item) => item.id === id);
}
