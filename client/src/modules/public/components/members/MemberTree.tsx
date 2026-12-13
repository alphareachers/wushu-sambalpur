import { getMembers } from "../../../../services/membersService";
import { getHomeContent } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import type { HomeSectionCopy } from "../../../../types";
import { OrgBranch } from "./OrgBranch";
import { buildOrgForest } from "./orgTreeUtils";

export function MemberTree({
  showHeading = true,
  heading,
}: {
  showHeading?: boolean;
  heading?: HomeSectionCopy;
}) {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [members, homeData] = await Promise.all([
      getMembers(),
      heading ? Promise.resolve(undefined) : getHomeContent(),
    ]);
    return { members, sectionHeading: heading ?? homeData?.sections.members };
  }, [showHeading, !!heading]);

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  const forest = buildOrgForest(data.members);
  if (!forest.length) return null;

  return (
    <section className="member-tree">
      {showHeading && data.sectionHeading && (
        <div className="center-heading">
          <p className="section-label">{data.sectionHeading.eyebrow}</p>
          <h2>{data.sectionHeading.title}</h2>
          <p>{data.sectionHeading.subtitle}</p>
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
