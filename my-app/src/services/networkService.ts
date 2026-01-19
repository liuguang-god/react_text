/**
 * networkService：全局“当前选中网络”的单一来源（非 React）
 *
 * 设计目标（KISS）：
 * - 服务层（RPC/合约地址/代币列表）可以随时读取当前网络
 * - UI 层可以切换网络，并通知订阅者刷新数据
 * - 使用 localStorage 持久化（刷新后保持）
 */

import { DEFAULT_NETWORK_ID, NETWORKS, type NetworkConfig, type NetworkId } from '../utils/networks';

const STORAGE_KEY = 'selected_network_id';
const listeners = new Set<() => void>();

export function getActiveNetworkId(): NetworkId {
  try {
    const v = localStorage.getItem(STORAGE_KEY) as NetworkId | null;
    if (v && NETWORKS[v]) return v;
    return DEFAULT_NETWORK_ID;
  } catch {
    return DEFAULT_NETWORK_ID;
  }
}

export function getActiveNetwork(): NetworkConfig {
  return NETWORKS[getActiveNetworkId()];
}

export function setActiveNetworkId(id: NetworkId): void {
  if (!NETWORKS[id]) return;
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // ignore
  }
  listeners.forEach(fn => fn());
}

export function subscribeActiveNetwork(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}


