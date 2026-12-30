import { afterEach, describe, expect, it, vi } from "vitest";
import { sessionSettings } from "../config/siteSettings";
import {
  forgotPassword,
  getAdminSectionConfig,
  getAuthContent,
  loginWithGoogle,
  loginWithPassword,
} from "../services/authService";
import { getRegisteredPermissions, hasPermission } from "../shared/permissions/permissions";

describe("auth service and admin permissions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });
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

  it("checks admin workspace modules strictly via permissions hydrated from /api/admin/meta", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          sections: [
            {
              key: "news",
              label: "News",
              singularLabel: "News Dispatch",
              description: "News dispatches",
              visitorTarget: "news",
              viewPermission: "news.view",
              createPermission: "news.create",
              editPermission: "news.edit",
              hidePermission: "news.unpublish",
              deletePermission: "news.delete",
              fields: [],
            },
            {
              key: "gallery",
              label: "Gallery",
              singularLabel: "Gallery Album",
              description: "Gallery albums",
              visitorTarget: "gallery",
              viewPermission: "gallery.view",
              createPermission: "gallery.upload_images",
              editPermission: "gallery.edit",
              hidePermission: "gallery.edit",
              deletePermission: "gallery.delete",
              fields: [],
            },
          ],
          fieldLimits: { news: { title: { type: "text", required: true, maxLength: 180 } } },
          permissions: ["gallery.view", "gallery.upload_images", "news.view"],
          imagePresets: [{ label: "Arena", value: "sections/arena.webp" }],
          validation: {
            activityTypes: ["Camps"],
            dojoLocalities: ["Hans Nagar"],
            medalValues: ["Gold"],
            medalTiers: ["State"],
            noticeDisplayModes: ["auto"],
            uploads: {
              image: { maxBytes: 15728640, allowedFormats: ["jpg"] },
              video: { maxBytes: 104857600, allowedFormats: ["mp4"] },
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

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
    expect(getRegisteredPermissions()).toContain("gallery.upload_images");
    expect(sessionSettings.inactivityTimeoutMs).toBe(30 * 60 * 1000);
  });
});
