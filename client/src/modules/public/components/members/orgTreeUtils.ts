import type { Member } from "../../../../types";

export type OrgNode = { member: Member; manager?: Member; children: OrgNode[] };

export function buildOrgForest(members: Member[]): OrgNode[] {
  const byId = new Map(members.map((m) => [m.id, m]));
  const childrenMap = new Map<string, Member[]>();
  const roots: Member[] = [];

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
  const buildNode = (member: Member, manager?: Member): OrgNode => {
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
