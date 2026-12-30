import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAdminEmailChangedEmail,
  buildAdminInviteEmail,
} from "../emails/adminAccountEmails.js";
import { asyncHandler } from "./asyncHandler.js";

test("asyncHandler forwards rejected promises from async handlers to next()", async () => {
  const expectedError = new Error("Simulated async failure");
  let forwarded = null;
  const wrapped = asyncHandler(async () => {
    throw expectedError;
  });

  await wrapped({}, {}, (err) => {
    forwarded = err;
  });
  assert.equal(forwarded, expectedError);
});

test("adminAccountEmails escape HTML special characters in invite and email-change notifications", () => {
  const invite = buildAdminInviteEmail({
    admin: { name: "<script>Admin</script>", email: "a@test.org", roleName: "Editor & Reviewer" },
    inviteUrl: "https://example.com/activate?token=abc",
  });
  assert.ok(invite.html.includes("&lt;script&gt;Admin&lt;/script&gt;"));
  assert.ok(invite.html.includes("Editor &amp; Reviewer"));

  const alert = buildAdminEmailChangedEmail({
    previous: { name: "Prev <Admin>", email: "old@test.org" },
    updated: { email: "new@test.org", roleName: "District Admin" },
    actor: { name: "Actor & Lead" },
  });
  assert.ok(alert.html.includes("Prev &lt;Admin&gt;"));
  assert.ok(alert.html.includes("Actor &amp; Lead"));
});
