import { parseCookieHeader, SESSION_COOKIE_NAME, verifySessionToken } from "./tokens.js";

export const DISTRICT_ADMIN_PERMISSIONS = [
  "public.view",
  "enquiry.submit",
  "news.create",
  "news.publish",
  "events.manage",
  "media.upload",
  "dojos.manage",
  "users.manage",
  "settings.edit",
  "audit.view",
];

export function hasPermission(user, permission) {
  return Boolean(user && Array.isArray(user.permissions) && user.permissions.includes(permission));
}

export function requireAuth(req, res, next) {
  const secret = process.env.AUTH_SECRET;
  const cookies = parseCookieHeader(req.headers.cookie);
  const user = verifySessionToken(cookies[SESSION_COOKIE_NAME], secret);
  if (!user) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  req.user = user;
  next();
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!hasPermission(req.user, permission)) {
      res.status(403).json({ error: "You do not have permission to perform this action." });
      return;
    }
    next();
  };
}
