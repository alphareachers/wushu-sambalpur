import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth, requirePermission } from "../auth/permissions.js";

const router = Router();

router.get("/overview", requireAuth, requirePermission("audit.view"), (req, res) => {
  res.json({
    dbState: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    userEmail: req.user.email,
    permissionCount: req.user.permissions.length,
    permissions: req.user.permissions,
  });
});

export default router;
