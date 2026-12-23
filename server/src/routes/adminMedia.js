import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import {
  buildSignedUploadPayload,
  getCloudinaryConfig,
  isCloudinaryConfigured,
  validateUploadMetadata,
} from "../auth/cloudinary.js";
import { denyIfMustChangePassword, hasPermission, requireAuth } from "../auth/permissions.js";
import { SECTION_PERMISSIONS } from "../content/validators.js";

const router = Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function canSignMediaUpload(user, section, resourceType) {
  if (resourceType === "video") {
    return hasPermission(user, "gallery.upload_videos");
  }
  const sectionRules = SECTION_PERMISSIONS[section];
  if (sectionRules) {
    if (sectionRules.create && hasPermission(user, sectionRules.create)) return true;
    if (sectionRules.edit && hasPermission(user, sectionRules.edit)) return true;
  }
  return hasPermission(user, "gallery.upload_images") || hasPermission(user, "gallery.edit");
}

router.use(requireAuth);

router.get(
  "/status",
  wrap(async (req, res) => {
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
  wrap(async (req, res) => {
    if (denyIfMustChangePassword(req, res, "media.sign")) return;

    const section = typeof req.body?.section === "string" ? req.body.section.trim() : "gallery";
    const resourceType =
      typeof req.body?.resourceType === "string" ? req.body.resourceType.trim() : "image";

    if (!["image", "video"].includes(resourceType)) {
      res.status(400).json({ error: "Resource type must be 'image' or 'video'." });
      return;
    }

    if (!canSignMediaUpload(req.user, section, resourceType)) {
      await recordAuditEvent({
        actor: req.user,
        action: "auth.permission_denied",
        targetType: "security",
        targetId: resourceType === "video" ? "gallery.upload_videos" : "gallery.upload_images",
        targetLabel: `media:${section}:${resourceType}`,
        metadata: { method: req.method, path: req.originalUrl, roleName: req.user.roleName },
      });
      res.status(403).json({
        error:
          resourceType === "video"
            ? "Permission 'gallery.upload_videos' is required to upload videos."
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
