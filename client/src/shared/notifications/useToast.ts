import { useMemo, useSyncExternalStore } from "react";
import {
  getNotificationsSnapshot,
  notify,
  subscribeNotifications,
  type NotificationItem,
} from "./notify";

export function useNotifications(): readonly NotificationItem[] {
  return useSyncExternalStore(
    subscribeNotifications,
    getNotificationsSnapshot,
    getNotificationsSnapshot,
  );
}

export function useToast() {
  return useMemo(() => notify, []);
}
