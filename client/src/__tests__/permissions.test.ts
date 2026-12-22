import { describe, expect, it } from "vitest";
import {
  DEFAULT_ROLE_PERMISSIONS,
  hasPermission,
  visitorSubject,
} from "../shared/permissions/permissions";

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

  it("maps editor, media manager, and admin permissions cleanly", () => {
    const media = { permissions: DEFAULT_ROLE_PERMISSIONS.mediaManager };
    const editor = { permissions: DEFAULT_ROLE_PERMISSIONS.editor };
    const admin = { permissions: DEFAULT_ROLE_PERMISSIONS.districtAdmin };

    expect(hasPermission(media, "gallery.upload_images")).toBe(true);
    expect(hasPermission(media, "gallery.upload_videos")).toBe(true);
    expect(hasPermission(media, "news.publish")).toBe(false);
    expect(hasPermission(editor, "news.create")).toBe(true);
    expect(hasPermission(editor, "roles.edit")).toBe(false);
    expect(hasPermission(editor, "notices.manage")).toBe(false);
    expect(hasPermission(admin, "admins.create")).toBe(true);
    expect(hasPermission(admin, "roles.create")).toBe(true);
    expect(hasPermission(admin, "permissions.assign")).toBe(true);
    expect(hasPermission(admin, "audit.view")).toBe(true);
    expect(hasPermission(admin, "notices.manage")).toBe(true);
  });
});
