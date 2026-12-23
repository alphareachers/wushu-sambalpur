import { recordAuditEvent } from "./auditLogger.js";
import { ALL_PERMISSION_IDS } from "./permissionRegistry.js";
import { getResolvedAdminById } from "./rbacStore.js";
import {
  formatSessionCookie,
  isSessionRevoked,
  parseCookieHeader,
  SESSION_COOKIE_NAME,
  validateAndTouchSession,
  verifySessionToken,
} from "./tokens.js";

export const DISTRICT_ADMIN_PERMISSIONS = [...ALL_PERMISSION_IDS];

export function hasPermission(user, permission) {
  if (!user || !Array.isArray(user.permissions)) return false;
  if (user.isSuperAdmin) return true;
  return user.permissions.includes(permission);
}

export function canGrant(actor, permissionIds) {
  if (!actor || !Array.isArray(actor.permissions)) return false;
  if (actor.isSuperAdmin) return true;
  const list = Array.isArray(permissionIds) ? permissionIds : [permissionIds];
  return list.every((id) => typeof id === "string" && actor.permissions.includes(id));
}

export function denyIfMustChangePassword(req, res, targetLabel = "password_change_required") {
  if (!req.user?.mustChangePassword) return false;
  void recordAuditEvent({
    actor: req.user,
    action: "auth.permission_denied",
    targetType: "security",
    targetId: "must_change_password",
    targetLabel,
    metadata: {
      method: req.method,
      path: req.originalUrl,
      roleName: req.user.roleName,
    },
  });
  res.status(403).json({
    error: "You must change your initial password before accessing the dashboard.",
    mustChangePassword: true,
  });
  return true;
}

export async function authenticateRequest(req) {
  const secret = process.env.AUTH_SECRET || "";
  if (!secret) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  const payload = verifySessionToken(token, secret);
  if (!payload) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  if (payload.sid && (await isSessionRevoked(payload.sid))) {
    return { ok: false, status: 401, error: "Session has been signed out. Please sign in again." };
  }
  const admin = await getResolvedAdminById(payload.sub);
  if (!admin || !admin.isActive || admin.status !== "active") {
    return { ok: false, status: 401, error: "Account is inactive or unavailable." };
  }
  if (payload.tv !== admin.tokenVersion) {
    return {
      ok: false,
      status: 401,
      error: "Session expired after password update. Please sign in again.",
    };
  }
  const activeCheck = await validateAndTouchSession(payload);
  if (!activeCheck.ok) {
    return {
      ok: false,
      status: 401,
      reason: "idle_timeout",
      error: "Session signed out after 30 minutes of inactivity. Please sign in again.",
    };
  }
  return { ok: true, user: admin, payload };
}

export function requireAuth(req, res, next) {
  Promise.resolve(authenticateRequest(req))
    .then((result) => {
      if (!result.ok) {
        if (result.reason === "idle_timeout") {
          res.setHeader("Set-Cookie", formatSessionCookie("", 0));
        }
        res.status(result.status).json({
          error: result.error,
          ...(result.reason === "idle_timeout" ? { expired: true } : {}),
        });
        return;
      }
      req.user = result.user;
      next();
    })
    .catch(next);
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (denyIfMustChangePassword(req, res, permission)) return;
    if (!hasPermission(req.user, permission)) {
      void recordAuditEvent({
        actor: req.user,
        action: "auth.permission_denied",
        targetType: "security",
        targetId: permission,
        targetLabel: permission,
        metadata: {
          method: req.method,
          path: req.originalUrl,
          roleName: req.user.roleName,
        },
      });
      res.status(403).json({ error: `Missing required permission: ${permission}` });
      return;
    }
    next();
  };
}

export function requireRole(expectedRole) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (denyIfMustChangePassword(req, res, `role:${expectedRole}`)) return;
    if (req.user.roleSlug !== expectedRole && req.user.roleId !== expectedRole) {
      void recordAuditEvent({
        actor: req.user,
        action: "auth.permission_denied",
        targetType: "security",
        targetId: String(expectedRole),
        targetLabel: `role:${expectedRole}`,
        metadata: {
          method: req.method,
          path: req.originalUrl,
          roleName: req.user.roleName,
        },
      });
      res.status(403).json({ error: "Insufficient role access for this action." });
      return;
    }
    next();
  };
}

export function requireSuperAdmin(req, res, next) {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  if (denyIfMustChangePassword(req, res, "super_admin")) return;
  if (!req.user.isSuperAdmin) {
    void recordAuditEvent({
      actor: req.user,
      action: "auth.permission_denied",
      targetType: "security",
      targetId: "super_admin",
      targetLabel: "Super Admin Required",
      metadata: {
        method: req.method,
        path: req.originalUrl,
        roleName: req.user.roleName,
      },
    });
    res.status(403).json({
      error: "Only a protected Super Admin can perform this administrative action.",
    });
    return;
  }
  next();
}
