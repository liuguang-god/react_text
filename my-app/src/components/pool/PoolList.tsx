/**
 * PoolList 流动池列表组件
 * 展示所有流动池
 */

import React, { useState } from 'react';
import { usePool } from '../../contexts/PoolContext';
import { PoolCard } from './PoolCard';
import { Loading } from '../common/Loading';
import { Button } from '../common/Button';
import { FiRefreshCw, FiSearch } from 'react-icons/fi';
import { useDebounce } from '../../hooks/useDebounce';

export function PoolList() {
  const { pools, loading, error, refreshPools } = usePool();
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  // 过滤流动池
  const filteredPools = pools.filter(pool => {
    if (!debouncedSearch) return true;
    const query = debouncedSearch.toLowerCase();
    return (
      pool.token0.symbol.toLowerCase().includes(query) ||
      pool.token1.symbol.toLowerCase().includes(query) ||
      pool.token0.name.toLowerCase().includes(query) ||
      pool.token1.name.toLowerCase().includes(query)
    );
  });

  if (loading && pools.length === 0) {
    return (
      <div className="flex justify-center py-20">
        <Loading size="lg" text="加载流动池数据..." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 错误提示 */}
      {error && (
        <div className="bg-accent-red bg-opacity-20 border border-accent-red rounded-xl p-4 text-center">
          <p className="text-accent-red">{error}</p>
        </div>
      )}

      {/* 流动池列表 */}
      {filteredPools.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-text-secondary">
            {searchQuery ? '未找到匹配的流动池' : '暂无流动池数据'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredPools.map(pool => (
            <PoolCard key={pool.address} pool={pool} />
          ))}
        </div>
      )}
    </div>
  );
}

