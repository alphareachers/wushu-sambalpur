import { useEffect, useRef } from "react";
import { sessionSettings } from "../../config/siteSettings";

interface UseIdleLogoutOptions {
  enabled: boolean;
  timeoutMs?: number;
  onTimeout: () => void | Promise<void>;
  onActivityPing?: () => void | Promise<void>;
}

const ACTIVITY_EVENTS: readonly (keyof WindowEventMap)[] = [
  "pointerdown",
  "keydown",
  "mousemove",
  "scroll",
  "touchstart",
];

/**
 * Automatically invokes `onTimeout` after `timeoutMs` (default 30 minutes) without user input
 * or after waking an idle tab, and throttles server keep-alive pings during active work.
 */
export function useIdleLogout({
  enabled,
  timeoutMs = sessionSettings.inactivityTimeoutMs,
  onTimeout,
  onActivityPing,
}: UseIdleLogoutOptions) {
  const onTimeoutRef = useRef(onTimeout);
  const onPingRef = useRef(onActivityPing);

  useEffect(() => {
    onTimeoutRef.current = onTimeout;
    onPingRef.current = onActivityPing;
  }, [onTimeout, onActivityPing]);

  useEffect(() => {
    if (!enabled) return;

    let lastActivityAt = Date.now();
    let lastPingAt = Date.now();
    let fired = false;

    function checkIdleState() {
      if (fired) return;
      const now = Date.now();
      if (now - lastActivityAt >= timeoutMs) {
        fired = true;
        void onTimeoutRef.current();
        return;
      }
      if (
        onPingRef.current &&
        lastActivityAt > lastPingAt &&
        now - lastPingAt >= sessionSettings.keepAliveIntervalMs
      ) {
        lastPingAt = now;
        void onPingRef.current();
      }
    }

    function recordActivity() {
      if (fired) return;
      const now = Date.now();
      if (now - lastActivityAt >= timeoutMs) {
        checkIdleState();
        return;
      }
      lastActivityAt = now;
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        checkIdleState();
      }
    }

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, recordActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    const timer = window.setInterval(checkIdleState, sessionSettings.checkIntervalMs);

    return () => {
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, recordActivity);
      }
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.clearInterval(timer);
    };
  }, [enabled, timeoutMs]);
}
