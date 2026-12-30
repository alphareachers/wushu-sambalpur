import { Router } from "express";
import { requireAuth, requirePermission } from "../auth/permissions.js";
import {
  createAdminController,
  deleteAdminController,
  listAdminsController,
  resendInviteController,
  updateAdminController,
} from "../controllers/adminUsersController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/", requireAuth, requirePermission("admins.view"), asyncHandler(listAdminsController));

router.post(
  "/",
  requireAuth,
  requirePermission("admins.create"),
  requirePermission("admins.assign_role"),
  asyncHandler(createAdminController),
);

router.post(
  "/:id/resend-invite",
  requireAuth,
  requirePermission("admins.create"),
  asyncHandler(resendInviteController),
);

router.patch(
  "/:id",
  requireAuth,
  requirePermission("admins.edit"),
  asyncHandler(updateAdminController),
);

router.delete(
  "/:id",
  requireAuth,
  requirePermission("admins.delete"),
  asyncHandler(deleteAdminController),
);

export default router;
