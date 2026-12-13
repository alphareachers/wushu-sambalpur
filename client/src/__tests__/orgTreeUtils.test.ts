import { describe, expect, it } from "vitest";
import type { Entry } from "../types";
import { buildOrgForest } from "../modules/public/components/members/orgTreeUtils";

describe("buildOrgForest", () => {
  it("constructs parent-child hierarchy from reportsTo and guards cycles", () => {
    const sample: Entry[] = [
      { id: "1", title: "President", designation: "President" },
      { id: "2", title: "Secretary", designation: "Secretary", reportsTo: "1" },
      { id: "3", title: "Joint Sec", designation: "Joint Secretary", reportsTo: "2" },
      { id: "4", title: "Self Loop", designation: "Advisor", reportsTo: "4" },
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
