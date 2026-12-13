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
    expect(hasPermission(visitorSubject, "settings.edit")).toBe(false);
  });

  it("denies null/undefined subjects", () => {
    expect(hasPermission(null, "public.view")).toBe(false);
    expect(hasPermission(undefined, "enquiry.submit")).toBe(false);
  });

  it("maps editor, media manager, and admin permissions cleanly", () => {
    const media = { permissions: DEFAULT_ROLE_PERMISSIONS.mediaManager };
    const editor = { permissions: DEFAULT_ROLE_PERMISSIONS.editor };
    const admin = { permissions: DEFAULT_ROLE_PERMISSIONS.districtAdmin };

    expect(hasPermission(media, "media.upload")).toBe(true);
    expect(hasPermission(media, "news.publish")).toBe(false);
    expect(hasPermission(editor, "news.publish")).toBe(true);
    expect(hasPermission(editor, "users.manage")).toBe(false);
    expect(hasPermission(admin, "audit.view")).toBe(true);
  });
});
