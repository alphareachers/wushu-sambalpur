import { describe, expect, it } from "vitest";
import { DEFAULT_SECTION_LIMIT, sliceSectionItems } from "../shared/components/ui/ViewMoreControl";

describe("section 3-card limit and View More slicing", () => {
  it("keeps all items when count is 3 or fewer", () => {
    expect(DEFAULT_SECTION_LIMIT).toBe(3);
    const two = [{ id: "1" }, { id: "2" }];
    const three = [{ id: "1" }, { id: "2" }, { id: "3" }];

    expect(sliceSectionItems(two, false)).toEqual({
      visible: two,
      remaining: 0,
      hasMore: false,
    });
    expect(sliceSectionItems(three, false)).toEqual({
      visible: three,
      remaining: 0,
      hasMore: false,
    });
  });

  it("caps collapsed view at 3 and reveals remaining items when expanded", () => {
    const items = [{ id: "1" }, { id: "2" }, { id: "3" }, { id: "4" }, { id: "5" }];

    const collapsed = sliceSectionItems(items, false);
    expect(collapsed.hasMore).toBe(true);
    expect(collapsed.remaining).toBe(2);
    expect(collapsed.visible).toEqual(items.slice(0, 3));

    const expanded = sliceSectionItems(items, true);
    expect(expanded.hasMore).toBe(true);
    expect(expanded.remaining).toBe(0);
    expect(expanded.visible).toEqual(items);
  });
});
