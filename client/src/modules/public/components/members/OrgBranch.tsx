import { Icon } from "../../../../shared/components/ui/Icon";
import type { OrgNode } from "./orgTreeUtils";

export function OrgBranch({ node, depth = 0 }: { node: OrgNode; depth?: number }) {
  const { member, manager, children } = node;
  return (
    <li className={`org-tree-item ${children.length ? "has-children" : ""}`}>
      <article
        className={`org-card ${depth === 0 ? "org-root" : depth === 1 ? "org-exec" : "org-committee"}`}
      >
        <div className="member-avatar">
          <Icon kind="person" />
        </div>
        <div className="org-info">
          <span className="org-role-pill">{member.designation}</span>
          <h3>{member.title}</h3>
          {manager && (
            <p className="org-reports-to">
              Reports to: {manager.title} ({manager.designation})
            </p>
          )}
          {member.bio && <p>{member.bio}</p>}
        </div>
      </article>
      {children.length > 0 && (
        <ul className="org-tree-list org-children">
          {children.map((child) => (
            <OrgBranch key={child.member.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}
