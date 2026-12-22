import { describe, expect, it } from "vitest";
import { sessionSettings } from "../config/siteSettings";
import {
  forgotPassword,
  getAdminSectionConfig,
  getAuthContent,
  loginWithGoogle,
  loginWithPassword,
} from "../services/authService";
import { hasPermission } from "../shared/permissions/permissions";

describe("auth service and admin permissions", () => {
  it("loads three portal options with only districtAdmin enabled", async () => {
    const content = await getAuthContent();
    expect(content.portals.map((p) => p.key)).toEqual(["districtAdmin", "editor", "mediaManager"]);
    expect(content.portals.find((p) => p.key === "districtAdmin")?.enabled).toBe(true);
    expect(content.portals.find((p) => p.key === "editor")?.enabled).toBe(false);
    expect(content.portals.find((p) => p.key === "mediaManager")?.enabled).toBe(false);
  });

  it("validates email and password before calling login or recovery endpoints", async () => {
    const badEmail = await loginWithPassword({
      portal: "districtAdmin",
      email: "invalid-email",
      password: "secret",
    });
    expect(badEmail.ok).toBe(false);

    const emptyPassword = await loginWithPassword({
      portal: "districtAdmin",
      email: "admin@sambalpurwushu.org",
      password: "",
    });
    expect(emptyPassword.ok).toBe(false);

    const badForgot = await forgotPassword("not-an-email");
    expect(badForgot.ok).toBe(false);

    const badGoogle = await loginWithGoogle({ credential: "" });
    expect(badGoogle.ok).toBe(false);
  });

  it("checks admin workspace modules strictly via permissions", async () => {
    const [content, config] = await Promise.all([getAuthContent(), getAdminSectionConfig()]);
    const limitedSubject = { permissions: ["gallery.view", "gallery.upload_images"] as const };

    const permitted = content.modules.filter((m) =>
      hasPermission(limitedSubject, m.requiredPermission),
    );
    expect(permitted.map((m) => m.id)).toEqual(["mod-media"]);

    const permittedSchemas = config.schemas.filter((s) =>
      hasPermission(limitedSubject, s.viewPermission),
    );
    expect(permittedSchemas.map((s) => s.key)).toEqual(["gallery"]);
    expect(sessionSettings.inactivityTimeoutMs).toBe(30 * 60 * 1000);
  });
});
