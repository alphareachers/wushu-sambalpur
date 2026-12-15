import { hashPassword } from "../src/auth/passwords.js";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error("Usage: npm run hash-password -- <password-at-least-8-chars>");
  process.exit(1);
}

console.log(hashPassword(password));
