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
  it("loads unified sign-in UI content without hardcoded role portals", async () => {
    const content = await getAuthContent();
    expect(content.loginPage.portalHeading).toBeTruthy();
    expect(content.modules.length).toBeGreaterThan(0);
  });

  it("validates email and password before calling login or recovery endpoints", async () => {
    const badEmail = await loginWithPassword({
      email: "invalid-email",
      password: "secret",
    });
    expect(badEmail.ok).toBe(false);

    const emptyPassword = await loginWithPassword({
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
