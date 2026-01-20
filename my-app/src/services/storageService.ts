/**
 * 本地存储服务
 * 用于管理用户自定义数据的持久化存储
 */

import { STORAGE_KEYS } from '../utils/constants';
import { Token } from '../utils/predefinedTokens';
import { normalizeAddress } from '../utils/address';
import { DEFAULT_NETWORK_ID, type NetworkId } from '../utils/networks';
import { getActiveNetworkId } from './networkService';

function tokenStorageKey(networkId: NetworkId): string {
  // 新版：按网络隔离导入代币
  return `${STORAGE_KEYS.IMPORTED_TOKENS}_${networkId}`;
}

function trackedPairsStorageKey(networkId: NetworkId): string {
  // 按网络隔离：避免用户切换网络后把别的链的 pair 地址拿来查询导致全空/报错
  return `${STORAGE_KEYS.TRACKED_PAIRS}_${networkId}`;
}

function migrateImportedTokensIfNeeded(networkId: NetworkId): void {
  // 兼容旧数据：以前只有一个 imported_tokens，不分网络
  // 迁移策略：仅在“新 key 为空、旧 key 有数据”时迁移一次
  try {
    const newKey = tokenStorageKey(networkId);
    const hasNew = !!localStorage.getItem(newKey);
    if (hasNew) return;

    const legacy = localStorage.getItem(STORAGE_KEYS.IMPORTED_TOKENS);
    if (!legacy) return;

    localStorage.setItem(newKey, legacy);
    // 不删除旧 key，避免用户回滚版本丢数据
  } catch {
    // ignore
  }
}

/**
 * 获取导入的代币列表
 * @returns 导入的代币数组
 */
export function getImportedTokens(networkId: NetworkId = getActiveNetworkId()): Token[] {
  try {
    migrateImportedTokensIfNeeded(networkId);
    const stored = localStorage.getItem(tokenStorageKey(networkId));
    if (!stored) return [];
    const parsed = JSON.parse(stored) as Token[];
    // 兼容历史数据：统一把地址规范化，避免 ethers v6 checksum 报错
    return (Array.isArray(parsed) ? parsed : []).map(t => ({
      ...t,
      address: normalizeAddress(t.address),
      isPredefined: false
    }));
  } catch (error) {
    console.error('读取导入代币失败:', error);
    return [];
  }
}

/**
 * 添加导入的代币
 * @param token 要添加的代币
 */
export function addImportedToken(token: Token, networkId: NetworkId = getActiveNetworkId()): void {
  try {
    const tokens = getImportedTokens(networkId);
    const normalizedToken = { ...token, address: normalizeAddress(token.address), isPredefined: false };
    
    // 检查是否已存在
    const exists = tokens.some(
      t => t.address.toLowerCase() === normalizedToken.address.toLowerCase()
    );
    
    if (!exists) {
      tokens.push(normalizedToken);
      localStorage.setItem(tokenStorageKey(networkId), JSON.stringify(tokens));
    }
  } catch (error) {
    console.error('保存导入代币失败:', error);
  }
}

/**
 * 移除导入的代币
 * @param address 代币地址
 */
export function removeImportedToken(address: string, networkId: NetworkId = getActiveNetworkId()): void {
  try {
    const tokens = getImportedTokens(networkId);
    const normalized = normalizeAddress(address);
    const filtered = tokens.filter(
      t => t.address.toLowerCase() !== normalized.toLowerCase()
    );
    localStorage.setItem(tokenStorageKey(networkId), JSON.stringify(filtered));
  } catch (error) {
    console.error('移除导入代币失败:', error);
  }
}

/**
 * 获取滑点设置
 * @returns 滑点百分比
 */
export function getSlippage(): number {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.SLIPPAGE);
    if (!stored) return 0.5; // 默认 0.5%
    return parseFloat(stored);
  } catch (error) {
    console.error('读取滑点设置失败:', error);
    return 0.5;
  }
}

/**
 * 保存滑点设置
 * @param slippage 滑点百分比
 */
export function setSlippage(slippage: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SLIPPAGE, slippage.toString());
  } catch (error) {
    console.error('保存滑点设置失败:', error);
  }
}

/**
 * 获取交易截止时间设置
 * @returns 截止时间（分钟）
 */
export function getDeadline(): number {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.DEADLINE);
    if (!stored) return 20; // 默认 20 分钟
    return parseInt(stored, 10);
  } catch (error) {
    console.error('读取截止时间设置失败:', error);
    return 20;
  }
}

/**
 * 保存交易截止时间设置
 * @param deadline 截止时间（分钟）
 */
export function setDeadline(deadline: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DEADLINE, deadline.toString());
  } catch (error) {
    console.error('保存截止时间设置失败:', error);
  }
}

/**
 * 清除所有存储数据
 */
export function clearAllStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.IMPORTED_TOKENS);
    localStorage.removeItem(STORAGE_KEYS.SLIPPAGE);
    localStorage.removeItem(STORAGE_KEYS.DEADLINE);
  } catch (error) {
    console.error('清除存储失败:', error);
  }
}

/**
 * 获取“已参与过的流动池(Pair)地址”列表
 * - 用于 Positions 快速加载：优先查这些 pair 的 balanceOf
 */
export function getTrackedPairs(networkId: NetworkId = getActiveNetworkId()): string[] {
  try {
    const stored = localStorage.getItem(trackedPairsStorageKey(networkId));
    if (!stored) return [];
    const parsed = JSON.parse(stored) as string[];
    return (Array.isArray(parsed) ? parsed : [])
      .map(a => normalizeAddress(a))
      .filter(Boolean);
  } catch (error) {
    console.error('读取 trackedPairs 失败:', error);
    return [];
  }
}

/**
 * 追加一个已知 Pair 地址（自动去重）
 */
export function addTrackedPair(pairAddress: string, networkId: NetworkId = getActiveNetworkId()): void {
  try {
    const normalized = normalizeAddress(pairAddress);
    const list = getTrackedPairs(networkId);
    const exists = list.some(a => a.toLowerCase() === normalized.toLowerCase());
    if (exists) return;
    list.push(normalized);
    localStorage.setItem(trackedPairsStorageKey(networkId), JSON.stringify(list));
  } catch (error) {
    console.error('保存 trackedPair 失败:', error);
  }
}

/**
 * 批量追加已知 Pair 地址（自动去重）
 */
export function addTrackedPairs(pairAddresses: string[], networkId: NetworkId = getActiveNetworkId()): void {
  try {
    const list = getTrackedPairs(networkId);
    const set = new Set(list.map(a => a.toLowerCase()));
    for (const addr of pairAddresses) {
      const normalized = normalizeAddress(addr);
      const key = normalized.toLowerCase();
      if (!set.has(key)) {
        set.add(key);
        list.push(normalized);
      }
    }
    localStorage.setItem(trackedPairsStorageKey(networkId), JSON.stringify(list));
  } catch (error) {
    console.error('批量保存 trackedPairs 失败:', error);
  }
}

/**
 * 获取缓存的数据
 * @param key 缓存键名
 * @returns 缓存的数据或null
 */
export function getCachedData<T>(key: string): T | null {
  try {
    const stored = localStorage.getItem(`cache_${key}`);
    if (!stored) return null;
    
    const { data, timestamp } = JSON.parse(stored);
    return data as T;
  } catch (error) {
    console.error('读取缓存失败:', error);
    return null;
  }
}

/**
 * 设置缓存数据
 * @param key 缓存键名
 * @param data 要缓存的数据
 * @param ttl 缓存有效期（毫秒），默认永久
 */
export function setCachedData<T>(key: string, data: T, ttl?: number): void {
  try {
    const cacheData = {
      data,
      timestamp: Date.now(),
      ttl
    };
    localStorage.setItem(`cache_${key}`, JSON.stringify(cacheData));
  } catch (error) {
    console.error('保存缓存失败:', error);
  }
}

/**
 * 检查缓存是否过期
 * @param key 缓存键名
 * @returns 是否过期
 */
export function isCacheExpired(key: string): boolean {
  try {
    const stored = localStorage.getItem(`cache_${key}`);
    if (!stored) return true;
    
    const { timestamp, ttl } = JSON.parse(stored);
    if (!ttl) return false; // 没有设置 TTL，永不过期
    
    return Date.now() - timestamp > ttl;
  } catch (error) {
    return true;
  }
}

/**
 * 清除缓存数据
 * @param key 缓存键名
 */
export function clearCache(key: string): void {
  try {
    localStorage.removeItem(`cache_${key}`);
  } catch (error) {
    console.error('清除缓存失败:', error);
  }
}

