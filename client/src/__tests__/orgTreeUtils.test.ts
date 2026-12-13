import { describe, expect, it } from "vitest";
import { buildOrgForest } from "../modules/public/components/members/orgTreeUtils";
import type { Member } from "../types";

describe("buildOrgForest", () => {
  it("constructs parent-child hierarchy from reportsTo and guards cycles", () => {
    const sample: Member[] = [
      { id: "1", title: "President", designation: "President", bio: "President bio" },
      {
        id: "2",
        title: "Secretary",
        designation: "Secretary",
        reportsTo: "1",
        bio: "Secretary bio",
      },
      {
        id: "3",
        title: "Joint Sec",
        designation: "Joint Secretary",
        reportsTo: "2",
        bio: "Joint Sec bio",
      },
      { id: "4", title: "Self Loop", designation: "Advisor", reportsTo: "4", bio: "Advisor bio" },
    ];

    const forest = buildOrgForest(sample);
    expect(forest).toHaveLength(2);
    expect(forest[0].member.id).toBe("1");
    expect(forest[0].children[0].member.id).toBe("2");
    expect(forest[0].children[0].children[0].member.id).toBe("3");
    expect(forest[1].member.id).toBe("4");
    expect(forest[1].children).toHaveLength(0);
  });
});
