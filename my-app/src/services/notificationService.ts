/**
 * notificationService：应用内通知中心（最小可用版本）
 *
 * 重要说明：
 * - 出于浏览器扩展安全隔离，网页应用无法读取 MetaMask 扩展里的“通知列表”内容。
 * - 因此这里实现的是“BeehiveSwap 应用内通知”，用于承接交易成功/失败/提示等信息，
 *   交互上尽量贴近 Uniswap 的通知入口。
 */

import { getActiveNetworkId } from './networkService';
import type { NetworkId } from '../utils/networks';

export type AppNotificationCategory = 'wallet' | 'web3';
export type AppNotificationType = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
  id: string;
  type: AppNotificationType;
  category: AppNotificationCategory;
  message: string;
  txHash?: string;
  networkId: NetworkId;
  createdAt: number; // ms
  read: boolean;
}

const STORAGE_KEY = 'beehiveswap_notifications_v1';
const listeners = new Set<() => void>();

/**
 * 关键点（修复 React 死循环）：
 * useSyncExternalStore 要求 getSnapshot() 返回“稳定引用”：
 * - 当底层存储未变化时，必须返回同一个数组实例
 * 否则 React 会认为 snapshot 一直在变，从而进入无限渲染（Maximum update depth exceeded）。
 */
let cachedRaw = '__INIT__';
let cachedSorted: AppNotification[] = [];

function safeRead(): AppNotification[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AppNotification[];
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function safeWrite(list: AppNotification[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function emit() {
  // 任何写入都会改变底层数据：使缓存失效，下一次 getNotifications() 重新计算一次
  cachedRaw = '__INVALID__';
  listeners.forEach(fn => fn());
}

export function subscribeNotifications(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getNotifications(): AppNotification[] {
  /**
   * 返回稳定的快照：
   * - 读取 localStorage 原始字符串作为“版本号”
   * - raw 不变 -> 直接返回同一个 cachedSorted 引用
   * - raw 变化 -> 重新 parse+sort 并更新缓存
   */
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    raw = null;
  }

  const key = raw ?? '';
  if (key === cachedRaw) return cachedSorted;

  cachedRaw = key;
  const list = safeRead();
  cachedSorted = list.slice().sort((a, b) => b.createdAt - a.createdAt);
  return cachedSorted;
}

export function addNotification(input: Omit<AppNotification, 'id' | 'createdAt' | 'networkId' | 'read'> & {
  networkId?: NetworkId;
  createdAt?: number;
}): AppNotification {
  const now = input.createdAt ?? Date.now();
  const netId = input.networkId ?? getActiveNetworkId();

  const item: AppNotification = {
    id: Math.random().toString(36).slice(2, 11),
    createdAt: now,
    networkId: netId,
    read: false,
    type: input.type,
    category: input.category,
    message: input.message,
    txHash: input.txHash
  };

  const list = safeRead();
  // 控制数量：最多保留 50 条，避免 localStorage 无限增长
  const next = [item, ...list].slice(0, 50);
  safeWrite(next);
  emit();
  return item;
}

export function markAllRead(): void {
  const list = safeRead();
  if (list.length === 0) return;
  const next = list.map(n => ({ ...n, read: true }));
  safeWrite(next);
  emit();
}

export function clearAllNotifications(): void {
  safeWrite([]);
  emit();
}


