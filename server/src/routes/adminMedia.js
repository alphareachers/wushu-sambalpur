import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import {
  buildSignedUploadPayload,
  getCloudinaryConfig,
  isCloudinaryConfigured,
  validateUploadMetadata,
} from "../services/cloudinaryService.js";
import { denyIfMustChangePassword, hasPermission, requireAuth } from "../auth/permissions.js";
import { SECTION_PERMISSIONS } from "../content/validators.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();

function canSignMediaUpload(user, section, resourceType) {
  const sectionRules = SECTION_PERMISSIONS[section];
  if (resourceType === "video") {
    if (section === "news" || section === "events") {
      return (
        hasPermission(user, "gallery.upload_videos") ||
        Boolean(sectionRules?.create && hasPermission(user, sectionRules.create)) ||
        Boolean(sectionRules?.edit && hasPermission(user, sectionRules.edit))
      );
    }
    return hasPermission(user, "gallery.upload_videos");
  }
  if (sectionRules) {
    if (sectionRules.create && hasPermission(user, sectionRules.create)) return true;
    if (sectionRules.edit && hasPermission(user, sectionRules.edit)) return true;
  }
  return hasPermission(user, "gallery.upload_images") || hasPermission(user, "gallery.edit");
}

router.use(requireAuth);

router.get(
  "/status",
  asyncHandler(async (req, res) => {
    if (denyIfMustChangePassword(req, res, "media.status")) return;
    const { folderPrefix } = getCloudinaryConfig();
    res.json({
      configured: isCloudinaryConfigured(),
      folderPrefix,
    });
  }),
);

router.post(
  "/sign",
  asyncHandler(async (req, res) => {
    if (denyIfMustChangePassword(req, res, "media.sign")) return;

    const section = typeof req.body?.section === "string" ? req.body.section.trim() : "gallery";
    const resourceType =
      typeof req.body?.resourceType === "string" ? req.body.resourceType.trim() : "image";

    if (!["image", "video"].includes(resourceType)) {
      res.status(400).json({ error: "Resource type must be 'image' or 'video'." });
      return;
    }

    if (!canSignMediaUpload(req.user, section, resourceType)) {
      const missingPermission =
        resourceType === "video"
          ? section === "news" || section === "events"
            ? `${section}.edit`
            : "gallery.upload_videos"
          : "gallery.upload_images";
      await recordAuditEvent({
        actor: req.user,
        action: "auth.permission_denied",
        targetType: "security",
        targetId: missingPermission,
        targetLabel: `media:${section}:${resourceType}`,
        metadata: { method: req.method, path: req.originalUrl, roleName: req.user.roleName },
      });
      res.status(403).json({
        error:
          resourceType === "video"
            ? section === "news" || section === "events"
              ? `You do not have permission to upload videos for ${section}.`
              : "Permission 'gallery.upload_videos' is required to upload videos."
            : "You do not have permission to upload images for this section.",
      });
      return;
    }

    const metadataError = validateUploadMetadata({
      resourceType,
      fileSize: req.body?.fileSize,
      fileName: req.body?.fileName,
    });
    if (metadataError) {
      res.status(400).json({ error: metadataError });
      return;
    }

    let signed;
    try {
      signed = buildSignedUploadPayload({ section, resourceType });
    } catch (err) {
      if (typeof err?.status === "number") throw err;
      res
        .status(400)
        .json({ error: err instanceof Error ? err.message : "Invalid upload request." });
      return;
    }

    await recordAuditEvent({
      actor: req.user,
      action: "media.upload_signed",
      targetType: "media",
      targetId: `${section}:${resourceType}`,
      targetLabel: signed.folder,
      metadata: { section, resourceType },
    });

    res.json(signed);
  }),
);

export default router;
