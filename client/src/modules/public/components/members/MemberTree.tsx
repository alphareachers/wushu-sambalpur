import { getMembers } from "../../../../services/membersService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import { OrgBranch } from "./OrgBranch";
import { buildOrgForest } from "./orgTreeUtils";

export function MemberTree({ showHeading = true }: { showHeading?: boolean }) {
  const { data: members, loading, error, retry } = useAsyncData(getMembers);
  if (loading || error || !members) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  const forest = buildOrgForest(members);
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
