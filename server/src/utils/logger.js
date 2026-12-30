// @ts-check
import pino from "pino";
import { isTestEnv } from "../config/env.js";

/**
 * Structured application logger for backend runtime events.
 * Silences standard log noise during automated tests unless LOG_LEVEL is set.
 */
const logger = pino({
  level: process.env.LOG_LEVEL || (isTestEnv() ? "silent" : "info"),
  base: { service: "wushu-sambalpur-api" },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "password",
      "token",
      "secret",
      "apiSecret",
    ],
    censor: "[REDACTED]",
  },
});

export default logger;
