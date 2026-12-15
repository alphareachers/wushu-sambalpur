import { describe, expect, it } from "vitest";
import { getAdminSectionConfig, getAuthContent, loginWithPassword } from "../services/authService";
import { hasPermission } from "../shared/permissions/permissions";

describe("auth service and admin permissions", () => {
  it("loads three portal options with only districtAdmin enabled", async () => {
    const content = await getAuthContent();
    expect(content.portals.map((p) => p.title)).toEqual([
      "District Admin",
      "Content Editor",
      "Media Manager",
    ]);
    const activePortals = content.portals.filter((p) => p.enabled);
    expect(activePortals.map((p) => p.key)).toEqual(["districtAdmin"]);
    expect(content.modules.length).toBeGreaterThan(0);
  });

  it("validates email and password before calling login endpoint", async () => {
    const badEmail = await loginWithPassword({
      portal: "districtAdmin",
      email: "not-an-email",
      password: "secret",
    });
    expect(badEmail.ok).toBe(false);

    const missingPassword = await loginWithPassword({
      portal: "districtAdmin",
      email: "admin@sambalpurwushu.org",
      password: "",
    });
    expect(missingPassword.ok).toBe(false);
  });

  it("checks admin workspace modules strictly via permissions", async () => {
    const [content, config] = await Promise.all([getAuthContent(), getAdminSectionConfig()]);
    const limitedSubject = { permissions: ["public.view", "media.upload"] as const };
    const permitted = content.modules.filter((m) =>
      hasPermission(limitedSubject, m.requiredPermission),
    );
    expect(permitted.map((m) => m.id)).toEqual(["mod-media"]);

    const permittedSchemas = config.schemas.filter((s) =>
      hasPermission(limitedSubject, s.viewPermission),
    );
    expect(permittedSchemas.map((s) => s.key)).toEqual(["gallery"]);
    expect(config.schemas.length).toBe(8);
  });
});
