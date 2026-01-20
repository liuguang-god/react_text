/**
 * Pool Context
 * 管理流动池数据状态
 */

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { PairInfo, getAllPairs, getPairInfo, getUserPools, getUserPoolsFromPairs } from '../services/pairService';
import { useWeb3 } from '../hooks/useWeb3';
import { useNetwork } from '../hooks/useNetwork';
import { addTrackedPairs, getTrackedPairs } from '../services/storageService';

interface PoolContextType {
  pools: PairInfo[];
  myPools: PairInfo[];
  loading: boolean;
  // “我的资金池/仓位”加载状态：用于避免页面先显示“暂无”，几秒后又出现数据的误导体验
  loadingMyPools: boolean;
  // 是否仍在后台补全“我的仓位”（用于顶部横幅提示：慢是正常的，别误以为没数据）
  syncingMyPools: boolean;
  // 是否已经发起过一次“我的资金池”查询（用于区分：未查询 vs 查询结果为空）
  myPoolsInitialized: boolean;
  error: string | null;
  refreshPools: () => Promise<void>;
  refreshMyPools: () => Promise<void>;
}

const PoolContext = createContext<PoolContextType | undefined>(undefined);

export function PoolProvider({ children }: { children: ReactNode }) {
  const { account, isConnected } = useWeb3();
  const { networkId } = useNetwork();
  const [pools, setPools] = useState<PairInfo[]>([]);
  const [myPools, setMyPools] = useState<PairInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMyPools, setLoadingMyPools] = useState(false);
  const [syncingMyPools, setSyncingMyPools] = useState(false);
  const [myPoolsInitialized, setMyPoolsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 刷新所有流动池
  const refreshPools = useCallback(async () => {
    // 防止重复请求
    if (loading) return;
    
    setLoading(true);
    setError(null);

    try {
      // 限制初始加载数量，避免请求过多
      const pairAddresses = await getAllPairs(20);
      const poolsData: PairInfo[] = [];

      // 批量获取流动池详细信息（限制并发数）
      // 公共 RPC 很容易触发限流：适当降低并发，换取稳定性
      const batchSize = 2; // 每次并发查询 2 个
      for (let i = 0; i < pairAddresses.length; i += batchSize) {
        const batch = pairAddresses.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(async (address) => {
            try {
              return await getPairInfo(address);
            } catch (error) {
              console.error(`获取池子 ${address} 失败:`, error);
              return null;
            }
          })
        );
        
        poolsData.push(...batchResults.filter((p): p is PairInfo => p !== null));
      }

      setPools(poolsData);
    } catch (err: any) {
      setError(err.message || '获取流动池列表失败');
      console.error('刷新流动池失败:', err);
    } finally {
      setLoading(false);
    }
  }, [loading, networkId]);

  // 刷新我的流动池
  const refreshMyPools = useCallback(async () => {
    if (!account) {
      setMyPools([]);
      setMyPoolsInitialized(false);
      setSyncingMyPools(false);
      return;
    }

    // 防止重复请求
    // 注意：快速阶段可能会把 loadingMyPools 置为 false，但后台深度扫描还没结束；因此用 syncingMyPools 作为真正的“是否在跑”标志
    if (syncingMyPools) return;

    setLoadingMyPools(true);
    setSyncingMyPools(true);
    try {
      /**
       * 两阶段加载（解决：慢 + 漏）
       * - 快速阶段：优先扫描本地缓存的“已知 Pair 地址”（trackedPairs），通常秒级返回
       * - 深度阶段：后台扫描 factory 的 allPairs（可能较慢），用于补齐“未缓存/外部添加”的仓位
       *
       * 说明：深度阶段完成后会把结果写回 trackedPairs，下一次刷新会更快更全。
       */
      const trackedPairs = getTrackedPairs(networkId);

      // 1) 快速阶段：如果有缓存的池子地址，先立刻查出来并展示（不阻塞用户）
      let quickPools: PairInfo[] = [];
      if (trackedPairs.length > 0) {
        quickPools = await getUserPoolsFromPairs(account, trackedPairs);
        if (quickPools.length > 0) {
          setMyPools(quickPools);
          setMyPoolsInitialized(true);
          // 让 UI 立刻展示；深度扫描放到后面继续跑
          setLoadingMyPools(false);
        }
      }

      // 2) 深度阶段：扫 allPairs 补齐（默认扫描上限不要太大，避免一次刷新卡很久）
      // 如果快速阶段已经有结果，这个阶段依然会跑，但用户不会被 Loading 挡住
      const deepPools = await getUserPools(account, 600);

      // 合并去重：以 pair address 为 key
      const mergedMap = new Map<string, PairInfo>();
      for (const p of [...quickPools, ...deepPools]) {
        mergedMap.set(p.address.toLowerCase(), p);
      }
      const merged = Array.from(mergedMap.values());

      setMyPools(merged);
      setMyPoolsInitialized(true);

      // 深度扫描到的池子写回缓存，下一次 Positions 刷新会更快
      addTrackedPairs(merged.map(p => p.address), networkId);
    } catch (err) {
      console.error('刷新我的流动池失败:', err);
      // 即使失败，也标记为初始化过，避免页面一直卡在 Loading；用户可手动点“刷新”重试
      setMyPoolsInitialized(true);
    } finally {
      setLoadingMyPools(false);
      setSyncingMyPools(false);
    }
  }, [account, networkId]);

  // 初始加载（只加载一次）
  useEffect(() => {
    let mounted = true;
    
    const loadPools = async () => {
      if (mounted) {
        // 切换网络后，先清空旧数据，避免“上一条链的池子”闪现
        setPools([]);
        setError(null);
        await refreshPools();
      }
    };
    
    loadPools();
    
    return () => {
      mounted = false;
    };
  }, [networkId]); // 网络切换时重新加载

  // 当账户连接时加载用户流动池（添加防抖）
  useEffect(() => {
    if (!isConnected || !account) {
      setMyPools([]);
      setMyPoolsInitialized(false);
      setSyncingMyPools(false);
      return;
    }

    // 防抖：延迟 500ms 执行，避免频繁请求
    // 体验优化：先进入 loading，避免 UI 先展示“暂无流动性头寸”再跳变
    setLoadingMyPools(true);
    setSyncingMyPools(true);
    const timer = setTimeout(() => {
      refreshMyPools();
    }, 500);

    return () => clearTimeout(timer);
  }, [isConnected, account]); // 移除 refreshMyPools 依赖，避免循环

  const value: PoolContextType = {
    pools,
    myPools,
    loading,
    loadingMyPools,
    syncingMyPools,
    myPoolsInitialized,
    error,
    refreshPools,
    refreshMyPools
  };

  return <PoolContext.Provider value={value}>{children}</PoolContext.Provider>;
}

export function usePool(): PoolContextType {
  const context = useContext(PoolContext);
  if (!context) {
    throw new Error('usePool 必须在 PoolProvider 内使用');
  }
  return context;
}

