import { ipKeyGenerator, MemoryStore, rateLimit } from "express-rate-limit";

const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX_ENTRIES = 5000;

export class BoundedRateLimitStore extends MemoryStore {
  constructor(maxEntries = DEFAULT_MAX_ENTRIES) {
    super();
    this.maxEntries = maxEntries;
  }

  async increment(key) {
    if (this.current.size >= this.maxEntries && !this.current.has(key)) {
      const oldestKey = this.current.keys().next().value;
      if (oldestKey !== undefined) {
        this.current.delete(oldestKey);
      }
    }
    return super.increment(key);
  }
}

export function clientIpKey(req) {
  return ipKeyGenerator(req.ip || "127.0.0.1");
}

export function createBoundedLimiter({
  limit,
  errorMessage,
  windowMs = DEFAULT_WINDOW_MS,
  maxEntries = DEFAULT_MAX_ENTRIES,
  skipSuccessfulRequests = false,
  keyGenerator = clientIpKey,
}) {
  const store = new BoundedRateLimitStore(maxEntries);
  const middleware = rateLimit({
    windowMs,
    limit,
    store,
    skipSuccessfulRequests,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator,
    handler: (_req, res) => {
      res.status(429).json({ error: errorMessage });
    },
  });
  return { middleware, store };
}
