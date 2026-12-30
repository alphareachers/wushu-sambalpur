import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getNotificationsSnapshot,
  notify,
  pauseNotification,
  resumeNotification,
} from "../shared/notifications/notify";

describe("centralized notification store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    notify.clear();
  });

  afterEach(() => {
    notify.clear();
    vi.useRealTimers();
  });

  it("supports success, error, warning, and info with longer duration for errors", () => {
    const sId = notify.success("Saved successfully");
    const eId = notify.error("Save failed");
    const wId = notify.warning("Session expiring soon");
    const iId = notify.info("Saved as draft");

    expect(getNotificationsSnapshot().map((n) => n.id)).toEqual([iId, wId, eId, sId]);

    vi.advanceTimersByTime(4300);
    expect(getNotificationsSnapshot().some((n) => n.id === sId)).toBe(false);
    expect(getNotificationsSnapshot().some((n) => n.id === iId)).toBe(false);
    expect(getNotificationsSnapshot().some((n) => n.id === wId)).toBe(true);
    expect(getNotificationsSnapshot().some((n) => n.id === eId)).toBe(true);

    vi.advanceTimersByTime(2500);
    expect(getNotificationsSnapshot()).toHaveLength(0);
  });

  it("deduplicates repeated identical notifications within the active window", () => {
    const first = notify.error("Invalid email or password. Please try again.");
    const second = notify.error("invalid email or password. please try again.");
    expect(first).toBe(second);
    expect(getNotificationsSnapshot()).toHaveLength(1);
  });

  it("supports loading progress updates that only settle after confirmation", () => {
    const uploadId = notify.loading("Uploading photo.webp…", { progress: 10 });
    vi.advanceTimersByTime(15000);
    expect(getNotificationsSnapshot()).toHaveLength(1);
    expect(getNotificationsSnapshot()[0]?.loading).toBe(true);

    notify.update(uploadId, { message: "Uploading photo.webp… 75%", loading: true, progress: 75 });
    expect(getNotificationsSnapshot()[0]?.progress).toBe(75);

    notify.update(uploadId, {
      type: "success",
      message: "Image uploaded successfully.",
      loading: false,
      progress: undefined,
    });
    expect(getNotificationsSnapshot()[0]?.type).toBe("success");
    expect(getNotificationsSnapshot()[0]?.loading).toBe(false);

    vi.advanceTimersByTime(4500);
    expect(getNotificationsSnapshot()).toHaveLength(0);
  });

  it("pauses and resumes auto-dismiss cleanly on hover", () => {
    const id = notify.success("Role created");
    vi.advanceTimersByTime(2000);
    pauseNotification(id);
    vi.advanceTimersByTime(8000);
    expect(getNotificationsSnapshot().some((n) => n.id === id)).toBe(true);

    resumeNotification(id);
    vi.advanceTimersByTime(2500);
    expect(getNotificationsSnapshot().some((n) => n.id === id)).toBe(false);
  });

  it("allows manual dismissal", () => {
    const id = notify.info("Link copied");
    notify.dismiss(id);
    vi.advanceTimersByTime(250);
    expect(getNotificationsSnapshot()).toHaveLength(0);
  });
});
