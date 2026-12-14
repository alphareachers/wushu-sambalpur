import { describe, expect, it } from "vitest";
import { nextFilterSearchParams, pageKeyFromPathname, routePath } from "../shared/utils/routing";

describe("routing helpers", () => {
  it("builds root-relative paths for home and inner pages", () => {
    expect(routePath("home")).toBe("/");
    expect(routePath("/")).toBe("/");
    expect(routePath("news")).toBe("/news");
    expect(routePath("/events/winter-camp")).toBe("/events/winter-camp");
    expect(routePath("contact#enquiry-form")).toBe("/contact#enquiry-form");
  });

  it("extracts page keys from pathnames", () => {
    expect(pageKeyFromPathname("/")).toBe("home");
    expect(pageKeyFromPathname("/news")).toBe("news");
    expect(pageKeyFromPathname("/events/winter-camp/sub/day-1")).toBe("events");
  });

  it("updates URLSearchParams cleanly while pruning cleared filters", () => {
    const start = new URLSearchParams("category=Camps&q=sanda");
    const updated = nextFilterSearchParams(start, { category: "", view: "list" });
    expect(updated.get("category")).toBeNull();
    expect(updated.get("q")).toBe("sanda");
    expect(updated.get("view")).toBe("list");
  });
});
