import { describe, expect, it } from "vitest";
import { getAuthContent } from "../services/authService";
import { hasPermission } from "../shared/permissions/permissions";

describe("RBAC module and capability gating", () => {
  it("hides admin, role, permission, and audit modules for content-only roles", async () => {
    const content = await getAuthContent();
    const contentEditor = {
      permissions: ["dashboard.view", "news.view", "news.create", "news.edit"] as const,
    };

    const visibleIds = content.modules
      .filter((m) => hasPermission(contentEditor, m.requiredPermission))
      .map((m) => m.id);

    expect(visibleIds).toContain("mod-profile");
    expect(visibleIds).toContain("mod-news");
    expect(visibleIds).not.toContain("mod-admins");
    expect(visibleIds).not.toContain("mod-roles");
    expect(visibleIds).not.toContain("mod-permissions");
    expect(visibleIds).not.toContain("mod-audit");
  });

  it("reveals full RBAC workspace modules for fully permitted administrators", async () => {
    const content = await getAuthContent();
    const fullAdmin = {
      isSuperAdmin: true,
      permissions: [] as const,
    };

    const visibleIds = content.modules
      .filter((m) => hasPermission(fullAdmin, m.requiredPermission))
      .map((m) => m.id);

    expect(visibleIds).toContain("mod-admins");
    expect(visibleIds).toContain("mod-roles");
    expect(visibleIds).toContain("mod-permissions");
    expect(visibleIds).toContain("mod-audit");
  });
});
