/**
 * useNotifications：订阅应用内通知中心
 * - 用 useSyncExternalStore 对齐 React 官方推荐订阅模型
 * - 让 Header 的红点能实时变化
 */
import { useMemo, useSyncExternalStore } from 'react';
import { getNotifications, subscribeNotifications, type AppNotification } from '../services/notificationService';

const EMPTY: AppNotification[] = [];

export function useNotifications() {
  const notifications = useSyncExternalStore(
    subscribeNotifications,
    () => getNotifications(),
    () => EMPTY
  );

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.read).length,
    [notifications]
  );

  return {
    notifications: notifications as AppNotification[],
    unreadCount
  };
}


