/**
 * MyPools 我的资金池组件
 * 展示用户参与的流动池
 */

import React from 'react';
import { usePool } from '../../contexts/PoolContext';
import { useWeb3 } from '../../hooks/useWeb3';
import { useNavigate } from 'react-router-dom';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { formatTokenAmount, formatLargeNumber, formatPercentage } from '../../utils/formatters';
import { calculateTVL } from '../../services/pairService';

export function MyPools() {
  const navigate = useNavigate();
  const { myPools, refreshMyPools, loadingMyPools, myPoolsInitialized } = usePool();
  const { isConnected, account } = useWeb3();

  if (!isConnected) {
    return (
      <Card className="text-center py-8">
        <p className="text-text-secondary mb-4">请先连接钱包查看您的流动池</p>
      </Card>
    );
  }

  // 正在从链上读取“我的 LP 余额”时展示 Loading，避免先显示空状态造成误解
  if (loadingMyPools || !myPoolsInitialized) {
    return (
      <div className="flex justify-center py-12">
        <Loading size="lg" text="加载我的资金池中..." />
      </div>
    );
  }

  if (myPools.length === 0) {
    return (
      <Card className="text-center py-8">
        <p className="text-text-secondary mb-4">您还没有参与任何流动池</p>
        <Button variant="primary" onClick={() => navigate('/add-liquidity')}>
          添加流动性
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">您的流动性头寸 ({myPools.length})</h2>
        <Button variant="secondary" size="sm" onClick={refreshMyPools}>
          刷新
        </Button>
      </div>

      {myPools.map(pool => {
        const tvl = calculateTVL(pool);
        const userValue = tvl * (pool.userShare || 0) / 100;

        return (
          <Card key={pool.address}>
            <div className="flex items-center justify-between mb-4">
              {/* 代币对 */}
              <div className="flex items-center">
                <div className="flex items-center -space-x-2 mr-3">
                  <div className="w-10 h-10 rounded-full bg-accent-gold flex items-center justify-center text-black font-bold border-2 border-bg-secondary">
                    {pool.token0.symbol.charAt(0)}
                  </div>
                  <div className="w-10 h-10 rounded-full bg-accent-green flex items-center justify-center text-black font-bold border-2 border-bg-secondary">
                    {pool.token1.symbol.charAt(0)}
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-lg">
                    {pool.token0.symbol}/{pool.token1.symbol}
                  </h3>
                  <span className="text-text-tertiary text-sm">V2</span>
                </div>
              </div>
            </div>

            {/* 数据展示 */}
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-text-secondary">我的份额:</span>
                <span className="font-medium">{formatPercentage(pool.userShare || 0, 4)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">价值:</span>
                <span className="font-medium text-accent-gold">
                  ${formatLargeNumber(userValue)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">LP代币:</span>
                <span className="font-medium">
                  {formatTokenAmount(pool.userBalance || 0n, 18, 6)}
                </span>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" size="sm" fullWidth onClick={() => navigate('/add-liquidity')}>
                添加
              </Button>
              <Button variant="secondary" size="sm" fullWidth onClick={() => navigate(`/remove-liquidity/${pool.address}`)}>
                移除
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

