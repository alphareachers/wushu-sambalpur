import { describe, expect, it } from "vitest";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { formatRolePermissionSummary } from "../shared/utils/permissionGroups";

describe("permission-based access control", () => {
  it("grants visitor public view and enquiry submission only", () => {
    expect(hasPermission(visitorSubject, "public.view")).toBe(true);
    expect(hasPermission(visitorSubject, "enquiry.submit")).toBe(true);
    expect(hasPermission(visitorSubject, "news.create")).toBe(false);
    expect(hasPermission(visitorSubject, "admins.view")).toBe(false);
    expect(hasPermission(visitorSubject, "roles.create")).toBe(false);
  });

  it("denies null and undefined subjects", () => {
    expect(hasPermission(null, "public.view")).toBe(false);
    expect(hasPermission(undefined, "public.view")).toBe(false);
  });

  it("evaluates granular role permissions and Super Admin bypass cleanly", () => {
    const media = {
      permissions: ["gallery.view", "gallery.upload_images", "gallery.upload_videos"] as const,
    };
    const editor = { permissions: ["news.view", "news.create", "news.edit"] as const };
    const testimonialsViewer = { permissions: ["testimonials.view"] as const };
    const superAdmin = { permissions: [] as const, isSuperAdmin: true };

    expect(hasPermission(media, "gallery.upload_images")).toBe(true);
    expect(hasPermission(media, "gallery.upload_videos")).toBe(true);
    expect(hasPermission(media, "news.publish")).toBe(false);
    expect(hasPermission(editor, "news.create")).toBe(true);
    expect(hasPermission(editor, "roles.edit")).toBe(false);
    expect(hasPermission(testimonialsViewer, "testimonials.view")).toBe(true);
    expect(hasPermission(testimonialsViewer, "recognitions.view")).toBe(false);
    expect(hasPermission(superAdmin, "roles.create")).toBe(true);
  });

  it("caps role permission meter percentages and avoids overflowing fractions like 53/42", () => {
    expect(formatRolePermissionSummary(53, 42)).toEqual({ label: "53 total", percent: 100 });
    expect(formatRolePermissionSummary(12, 42)).toEqual({ label: "12/42", percent: 29 });
    expect(formatRolePermissionSummary(0, 42)).toEqual({ label: "0/42", percent: 0 });
  });
});
