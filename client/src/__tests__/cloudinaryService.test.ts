import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyAdminMetadata,
  getAdminFieldLimits,
  getAdminSectionSchemas,
  resetAdminMetadataForTests,
} from "../data/adminSchemas";
import { fieldsFor } from "../shared/components/ui/recordFieldLabels";
import {
  deriveVideoPosterUrl,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  requestCloudinarySignature,
  validateCloudinaryFile,
} from "../services/cloudinaryService";

describe("cloudinary upload helpers", () => {
  afterEach(() => {
    resetAdminMetadataForTests();
    vi.restoreAllMocks();
  });

  it("validates image and video file types and size caps", () => {
    expect(
      validateCloudinaryFile({ name: "camp.webp", size: 512_000, type: "image/webp" }, "image"),
    ).toBeNull();
    expect(
      validateCloudinaryFile({ name: "script.svg", size: 2048, type: "image/svg+xml" }, "image"),
    ).toContain("JPG, PNG, WebP, or AVIF");
    expect(
      validateCloudinaryFile(
        { name: "huge.jpg", size: MAX_IMAGE_UPLOAD_BYTES + 1, type: "image/jpeg" },
        "image",
      ),
    ).toContain("15 MB");

    expect(
      validateCloudinaryFile({ name: "bout.mp4", size: 4_000_000, type: "video/mp4" }, "video"),
    ).toBeNull();
    expect(
      validateCloudinaryFile({ name: "notes.txt", size: 100, type: "text/plain" }, "video"),
    ).toContain("MP4, WebM, or MOV");
    expect(
      validateCloudinaryFile(
        { name: "huge.mp4", size: MAX_VIDEO_UPLOAD_BYTES + 1, type: "video/mp4" },
        "video",
      ),
    ).toContain("100 MB");
  });

  it("derives Cloudinary poster thumbnail URLs from uploaded video URLs", () => {
    expect(
      deriveVideoPosterUrl(
        "https://res.cloudinary.com/demo/video/upload/v1766250000/wushu-sambalpur/gallery/sanda.mp4",
      ),
    ).toBe(
      "https://res.cloudinary.com/demo/video/upload/v1766250000/wushu-sambalpur/gallery/sanda.jpg",
    );
    expect(deriveVideoPosterUrl("https://cdn.example.com/clip.mp4")).toBe("");
  });

  it("requests signed Cloudinary upload params with CSRF header", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          cloudName: "wushu-demo",
          apiKey: "key_123",
          timestamp: 1766250000,
          signature: "sig_abc",
          folder: "wushu-sambalpur/gallery",
          resourceType: "image",
          uploadUrl: "https://api.cloudinary.com/v1_1/wushu-demo/image/upload",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const signed = await requestCloudinarySignature("gallery", "image");
    expect(signed.cloudName).toBe("wushu-demo");
    expect(signed.folder).toBe("wushu-sambalpur/gallery");

    const [, requestInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(requestInit.credentials).toBe("include");
    expect((requestInit.headers as Record<string, string>)["X-Requested-With"]).toBe("fetch");
  });

  it("hydrates section schemas and field limits from backend metadata without duplicating copies", () => {
    expect(getAdminSectionSchemas()).toEqual([]);
    applyAdminMetadata({
      sections: [
        {
          key: "news",
          label: "News",
          singularLabel: "News Dispatch",
          description: "News",
          visitorTarget: "news",
          viewPermission: "news.view",
          createPermission: "news.create",
          editPermission: "news.edit",
          hidePermission: "news.unpublish",
          deletePermission: "news.delete",
          fields: [
            { key: "title", label: "Headline", type: "text", required: true, maxLength: 180 },
            { key: "video", label: "Video Clip (Optional)", type: "video" },
          ],
        },
      ],
      fieldLimits: { news: { title: { type: "text", required: true, maxLength: 180 } } },
      permissions: ["news.view"],
      imagePresets: [],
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
    });
    const newsSchema = getAdminSectionSchemas().find((s) => s.key === "news");
    expect(newsSchema?.fields.some((f) => f.key === "video" && f.type === "video")).toBe(true);
    expect(getAdminFieldLimits("news")?.title?.maxLength).toBe(180);
    const galleryOverviewLabels = fieldsFor("gallery").map(([label]) => label);
    expect(galleryOverviewLabels).toContain("Photographs");
    expect(galleryOverviewLabels).toContain("Videos");
  });
});
