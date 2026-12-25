import { describe, expect, it } from "vitest";
import { prependItem, removeById, replaceById } from "../shared/hooks/useAsyncData";

describe("targeted admin list updates", () => {
  it("replaceById updates only the matching item and preserves sibling references", () => {
    const news1 = { id: "news-1", title: "District Championship", hidden: false };
    const news2 = { id: "news-2", title: "Selection Trials", hidden: false };
    const news3 = { id: "news-3", title: "Camp Schedule", hidden: false };
    const original = [news1, news2, news3];

    const hiddenNews2 = { ...news2, hidden: true };
    const updated = replaceById(original, hiddenNews2);

    expect(updated).toHaveLength(3);
    expect(updated[0]).toBe(news1);
    expect(updated[1]).toBe(hiddenNews2);
    expect(updated[1].hidden).toBe(true);
    expect(updated[2]).toBe(news3);
  });

  it("prependItem and removeById leave untouched sibling item references intact", () => {
    const itemA = { id: "a", title: "Item A" };
    const itemB = { id: "b", title: "Item B" };
    const itemC = { id: "c", title: "Item C" };

    const withNew = prependItem([itemA, itemB], itemC);
    expect(withNew[0]).toBe(itemC);
    expect(withNew[1]).toBe(itemA);
    expect(withNew[2]).toBe(itemB);

    const afterDelete = removeById(withNew, "a");
    expect(afterDelete).toHaveLength(2);
    expect(afterDelete[0]).toBe(itemC);
    expect(afterDelete[1]).toBe(itemB);
  });
});
