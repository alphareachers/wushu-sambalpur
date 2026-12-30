export type NotificationType = "success" | "error" | "warning" | "info";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  message: string;
  title?: string;
  loading?: boolean;
  progress?: number;
  durationMs: number;
  exiting?: boolean;
  createdAt: number;
}

export interface NotifyOptions {
  id?: string;
  title?: string;
  durationMs?: number;
  loading?: boolean;
  progress?: number;
}

type Listener = (items: readonly NotificationItem[]) => void;

const DEFAULT_DURATIONS: Record<NotificationType, number> = {
  success: 4000,
  info: 4200,
  warning: 5200,
  error: 6500,
};

const MAX_VISIBLE_NOTIFICATIONS = 4;
const EXIT_ANIMATION_MS = 220;
const DEDUPE_WINDOW_MS = 2500;

let nextSequence = 1;
let notifications: NotificationItem[] = [];
const listeners = new Set<Listener>();
const dismissTimers = new Map<string, ReturnType<typeof setTimeout>>();
const removeTimers = new Map<string, ReturnType<typeof setTimeout>>();
const remainingDurations = new Map<string, number>();
const timerStarts = new Map<string, number>();
const pausedIds = new Set<string>();

function emit() {
  const snapshot = notifications.slice();
  for (const listener of listeners) {
    listener(snapshot);
  }
}

function clearTimers(id: string) {
  const dismissTimer = dismissTimers.get(id);
  if (dismissTimer) {
    clearTimeout(dismissTimer);
    dismissTimers.delete(id);
  }
  const removeTimer = removeTimers.get(id);
  if (removeTimer) {
    clearTimeout(removeTimer);
    removeTimers.delete(id);
  }
  remainingDurations.delete(id);
  timerStarts.delete(id);
  pausedIds.delete(id);
}

function startDismissTimer(id: string, delayMs: number) {
  const existing = dismissTimers.get(id);
  if (existing) clearTimeout(existing);

  if (delayMs <= 0) {
    remainingDurations.delete(id);
    timerStarts.delete(id);
    return;
  }

  remainingDurations.set(id, delayMs);
  if (pausedIds.has(id)) return;

  timerStarts.set(id, Date.now());
  const timer = setTimeout(() => {
    dismissTimers.delete(id);
    remainingDurations.delete(id);
    timerStarts.delete(id);
    dismissNotification(id);
  }, delayMs);
  dismissTimers.set(id, timer);
}

export function subscribeNotifications(listener: Listener): () => void {
  listeners.add(listener);
  listener(notifications.slice());
  return () => {
    listeners.delete(listener);
  };
}

export function getNotificationsSnapshot(): readonly NotificationItem[] {
  return notifications;
}

export function pauseNotification(id: string): void {
  if (pausedIds.has(id)) return;
  pausedIds.add(id);
  const timer = dismissTimers.get(id);
  const startedAt = timerStarts.get(id);
  const currentRemaining = remainingDurations.get(id);
  if (timer && startedAt !== undefined && currentRemaining !== undefined) {
    clearTimeout(timer);
    dismissTimers.delete(id);
    const elapsed = Date.now() - startedAt;
    remainingDurations.set(id, Math.max(400, currentRemaining - elapsed));
    timerStarts.delete(id);
  }
}

export function resumeNotification(id: string): void {
  if (!pausedIds.delete(id)) return;
  const remaining = remainingDurations.get(id);
  if (remaining !== undefined && remaining > 0) {
    startDismissTimer(id, remaining);
  }
}

export function dismissNotification(id: string): void {
  const target = notifications.find((item) => item.id === id);
  if (!target) {
    clearTimers(id);
    return;
  }
  const dismissTimer = dismissTimers.get(id);
  if (dismissTimer) {
    clearTimeout(dismissTimer);
    dismissTimers.delete(id);
  }
  remainingDurations.delete(id);
  timerStarts.delete(id);
  pausedIds.delete(id);

  if (target.exiting || typeof window === "undefined") {
    notifications = notifications.filter((item) => item.id !== id);
    clearTimers(id);
    emit();
    return;
  }

  notifications = notifications.map((item) => (item.id === id ? { ...item, exiting: true } : item));
  emit();

  if (!removeTimers.has(id)) {
    const timer = setTimeout(() => {
      removeTimers.delete(id);
      notifications = notifications.filter((item) => item.id !== id);
      emit();
    }, EXIT_ANIMATION_MS);
    removeTimers.set(id, timer);
  }
}

export function clearNotifications(): void {
  for (const id of [...dismissTimers.keys(), ...removeTimers.keys()]) {
    clearTimers(id);
  }
  notifications = [];
  emit();
}

function pushNotification(
  type: NotificationType,
  rawMessage: string,
  options: NotifyOptions = {},
): string {
  const message = rawMessage.trim();
  if (!message) return "";

  const now = Date.now();
  const durationMs =
    options.durationMs !== undefined
      ? options.durationMs
      : options.loading
        ? 0
        : DEFAULT_DURATIONS[type];

  if (options.id) {
    const byId = notifications.find((item) => item.id === options.id);
    if (byId) {
      return updateNotification(options.id, {
        type,
        message,
        title: options.title,
        loading: Boolean(options.loading),
        progress: options.progress,
        durationMs,
      });
    }
  }

  const normalized = message.toLowerCase();
  const duplicate = notifications.find(
    (item) =>
      !item.exiting &&
      item.type === type &&
      !item.loading &&
      !options.loading &&
      item.message.trim().toLowerCase() === normalized &&
      now - item.createdAt <= DEDUPE_WINDOW_MS,
  );
  if (duplicate) {
    notifications = notifications.map((item) =>
      item.id === duplicate.id ? { ...item, createdAt: now } : item,
    );
    startDismissTimer(duplicate.id, durationMs);
    emit();
    return duplicate.id;
  }

  const id = options.id || `toast-${nextSequence++}`;
  const entry: NotificationItem = {
    id,
    type,
    message,
    title: options.title,
    loading: options.loading,
    progress: options.progress,
    durationMs,
    exiting: false,
    createdAt: now,
  };

  notifications = [entry, ...notifications];
  if (notifications.length > MAX_VISIBLE_NOTIFICATIONS) {
    const overflow = notifications.slice(MAX_VISIBLE_NOTIFICATIONS);
    for (const stale of overflow) {
      clearTimers(stale.id);
    }
    notifications = notifications.slice(0, MAX_VISIBLE_NOTIFICATIONS);
  }

  startDismissTimer(id, durationMs);
  emit();
  return id;
}

export function updateNotification(
  id: string,
  patch: Partial<Pick<NotificationItem, "type" | "message" | "title" | "loading" | "progress">> & {
    durationMs?: number;
  },
): string {
  const existing = notifications.find((item) => item.id === id);
  if (!existing) {
    return pushNotification(patch.type ?? "info", patch.message ?? "", {
      id,
      title: patch.title,
      loading: patch.loading,
      progress: patch.progress,
      durationMs: patch.durationMs,
    });
  }

  const nextType = patch.type ?? existing.type;
  const nextLoading = patch.loading ?? false;
  const nextDuration =
    patch.durationMs !== undefined
      ? patch.durationMs
      : nextLoading
        ? 0
        : DEFAULT_DURATIONS[nextType];

  notifications = notifications.map((item) =>
    item.id === id
      ? {
          ...item,
          type: nextType,
          message: patch.message !== undefined ? patch.message : item.message,
          title: patch.title !== undefined ? patch.title : item.title,
          loading: nextLoading,
          progress: patch.progress,
          durationMs: nextDuration,
          exiting: false,
          createdAt: Date.now(),
        }
      : item,
  );
  startDismissTimer(id, nextDuration);
  emit();
  return id;
}

export const notify = {
  success: (message: string, options?: NotifyOptions) =>
    pushNotification("success", message, options),
  error: (message: string, options?: NotifyOptions) => pushNotification("error", message, options),
  warning: (message: string, options?: NotifyOptions) =>
    pushNotification("warning", message, options),
  info: (message: string, options?: NotifyOptions) => pushNotification("info", message, options),
  loading: (message: string, options?: NotifyOptions) =>
    pushNotification("info", message, { ...options, loading: true, durationMs: 0 }),
  update: updateNotification,
  dismiss: dismissNotification,
  clear: clearNotifications,
};
