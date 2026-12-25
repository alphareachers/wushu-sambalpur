import { useState } from "react";
import { getImageUrl } from "../../../../services/mediaService";
import { Icon } from "../../../../shared/components/ui/Icon";
import { isSafeUrl } from "../../../../shared/utils/security";
import type { OrgNode } from "./orgTreeUtils";

export function OrgBranch({ node, depth = 0 }: { node: OrgNode; depth?: number }) {
  const { member, children } = node;
  const photoUrl = member.image?.src ? getImageUrl(member.image.src) : "";
  const [failedPhotoUrl, setFailedPhotoUrl] = useState("");

  const showPhoto = Boolean(photoUrl && isSafeUrl(photoUrl) && failedPhotoUrl !== photoUrl);

  return (
    <li className={`org-tree-item ${children.length ? "has-children" : ""}`}>
      <article
        className={`org-card ${depth === 0 ? "org-root" : depth === 1 ? "org-exec" : "org-committee"}`}
      >
        <div className="member-avatar">
          {showPhoto ? (
            <img
              src={photoUrl}
              alt={member.image?.alt || `${member.title} (${member.designation})`}
              loading="lazy"
              onError={() => setFailedPhotoUrl(photoUrl)}
            />
          ) : (
            <Icon kind="person" />
          )}
        </div>
        <div className="org-info">
          <span className="org-role-pill">{member.designation}</span>
          <h3>{member.title}</h3>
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
