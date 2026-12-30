// @ts-check
import {
  createAdminAccountService,
  deleteAdminAccountService,
  listVisibleAdmins,
  resendAdminInviteService,
  updateAdminAccountService,
} from "../services/adminUsersService.js";

/**
 * @param {import("express").Request & { user?: any }} req
 * @param {import("express").Response} res
 */
export async function listAdminsController(req, res) {
  const result = await listVisibleAdmins({ query: req.query, actor: req.user });
  res.json(result);
}

/**
 * @param {import("express").Request & { user?: any }} req
 * @param {import("express").Response} res
 */
export async function createAdminController(req, res) {
  const result = await createAdminAccountService({ body: req.body, actor: req.user });
  res.status(result.status).json(result.payload);
}

/**
 * @param {import("express").Request & { user?: any }} req
 * @param {import("express").Response} res
 */
export async function resendInviteController(req, res) {
  const result = await resendAdminInviteService({ id: req.params.id, actor: req.user });
  res.status(result.status).json(result.payload);
}

/**
 * @param {import("express").Request & { user?: any }} req
 * @param {import("express").Response} res
 */
export async function updateAdminController(req, res) {
  const result = await updateAdminAccountService({
    id: req.params.id,
    body: req.body,
    actor: req.user,
  });
  res.status(result.status).json(result.payload);
}

/**
 * @param {import("express").Request & { user?: any }} req
 * @param {import("express").Response} res
 */
export async function deleteAdminController(req, res) {
  const result = await deleteAdminAccountService({ id: req.params.id, actor: req.user });
  res.status(result.status).json(result.payload);
}
