export function assertNoMemberCycle(members, targetId, nextReportsTo) {
  if (!nextReportsTo) return;
  const normalizedTarget = String(targetId || "").trim();
  const normalizedParent = String(nextReportsTo).trim();
  if (!normalizedParent) return;

  if (normalizedTarget && normalizedTarget === normalizedParent) {
    const err = new Error("A member cannot report to themselves.");
    err.status = 400;
    throw err;
  }

  const parentMap = new Map();
  for (const item of members || []) {
    const itemId = String(item?.id || "").trim();
    if (!itemId) continue;
    const supervisor = String(item?.reportsTo || "").trim();
    if (supervisor) parentMap.set(itemId, supervisor);
  }
  if (normalizedTarget) {
    parentMap.set(normalizedTarget, normalizedParent);
  }

  const visited = new Set(normalizedTarget ? [normalizedTarget] : []);
  let cursor = normalizedParent;
  while (cursor) {
    if (visited.has(cursor)) {
      const err = new Error("Reporting hierarchy cannot form a circular loop.");
      err.status = 400;
      throw err;
    }
    visited.add(cursor);
    cursor = parentMap.get(cursor) || "";
  }
}
