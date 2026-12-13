import type { Entry } from "../../../../types";

export type OrgNode = { member: Entry; manager?: Entry; children: OrgNode[] };

export function buildOrgForest(members: Entry[]): OrgNode[] {
  const byId = new Map(members.map((m) => [m.id, m]));
  const childrenMap = new Map<string, Entry[]>();
  const roots: Entry[] = [];

  for (const m of members) {
    if (m.reportsTo && m.reportsTo !== m.id && byId.has(m.reportsTo)) {
      const list = childrenMap.get(m.reportsTo) ?? [];
      list.push(m);
      childrenMap.set(m.reportsTo, list);
    } else {
      roots.push(m);
    }
  }

  const visited = new Set<string>();
  const buildNode = (member: Entry, manager?: Entry): OrgNode => {
    visited.add(member.id);
    const directReports = (childrenMap.get(member.id) ?? []).filter(
      (child) => !visited.has(child.id),
    );
    return {
      member,
      manager,
      children: directReports.map((child) => buildNode(child, member)),
    };
  };

  return roots.map((root) => buildNode(root));
}
