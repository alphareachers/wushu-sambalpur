import { contentService } from "../../../../services/contentService";
import { OrgBranch } from "./OrgBranch";
import { buildOrgForest } from "./orgTreeUtils";

export function MemberTree({ showHeading = true }: { showHeading?: boolean }) {
  const forest = buildOrgForest(contentService.getListings("members"));
  if (!forest.length) return null;

  return (
    <section className="member-tree">
      {showHeading && (
        <div className="center-heading">
          <p className="section-label">Executive Leadership</p>
          <h2>Association Members</h2>
          <p>
            The dedicated leadership guiding training, camps, officiating, and Wushu growth across
            Sambalpur.
          </p>
        </div>
      )}

      <div className="org-tree-canvas">
        <ul className="org-tree-list org-forest">
          {forest.map((rootNode) => (
            <OrgBranch key={rootNode.member.id} node={rootNode} depth={0} />
          ))}
        </ul>
      </div>
    </section>
  );
}
