/**
 * PositionsPage
 * 参考 Uniswap /positions 的信息结构：展示用户持仓（V2 以 LP token 余额表示）
 */

import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePool } from '../contexts/PoolContext';
import { useWeb3 } from '../hooks/useWeb3';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Loading } from '../components/common/Loading';
import { formatLargeNumber, formatPercentage, formatTokenAmount } from '../utils/formatters';
import { calculateTVL } from '../services/pairService';

export function PositionsPage() {
  const navigate = useNavigate();
  const { isConnected, isCorrectNetwork, connect, switchNetwork, account } = useWeb3();
  const { myPools, loadingMyPools, syncingMyPools, myPoolsInitialized, refreshMyPools } = usePool();
  const autoRefreshedRef = useRef(false);

  // 进入 Positions 页面时自动刷新一次，避免“添加流动性后跳转过来仍是旧数据”
  useEffect(() => {
    if (!isConnected || !isCorrectNetwork) return;
    if (autoRefreshedRef.current) return;
    autoRefreshedRef.current = true;
    refreshMyPools();
  }, [isConnected, isCorrectNetwork, refreshMyPools]);

  // 未连接：提示连接
  if (!isConnected) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Positions</h1>
          <Button variant="primary" className="whitespace-nowrap" onClick={() => navigate('/add-liquidity')}>
            {/* 极窄屏用短文案，避免按钮文字上下换行 */}
            <span className="hidden sm:inline">New position</span>
            <span className="sm:hidden">New</span>
          </Button>
        </div>

        <Card className="text-center py-10">
          <p className="text-text-secondary mb-4">连接钱包以查看您的流动性头寸</p>
          <Button variant="blue" onClick={connect}>
            连接 MetaMask
          </Button>
        </Card>
      </div>
    );
  }

  // 已连接但网络不对：提示切网（读数据仍可展示，但交易需要）
  if (!isCorrectNetwork) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Positions</h1>
          <Button variant="primary" className="whitespace-nowrap" onClick={() => navigate('/add-liquidity')}>
            <span className="hidden sm:inline">New position</span>
            <span className="sm:hidden">New</span>
          </Button>
        </div>

        <Card className="text-center py-10">
          <p className="text-text-secondary mb-4">请切换到 BSC Testnet 后再进行创建/移除流动性等操作</p>
          <Button variant="primary" onClick={switchNetwork}>
            切换网络
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-white">Positions</h1>
          <p className="text-text-tertiary text-xs mt-1">
            {account ? (
              <span className="block truncate" title={account}>
                当前账户：{account}
              </span>
            ) : (
              ''
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-nowrap shrink-0">
          <Button variant="secondary" size="sm" className="whitespace-nowrap" onClick={refreshMyPools}>
            <span className="hidden sm:inline">刷新</span>
            <span className="sm:hidden">刷新</span>
          </Button>
          <Button variant="primary" className="whitespace-nowrap" onClick={() => navigate('/add-liquidity')}>
            <span className="hidden sm:inline">New position</span>
            <span className="sm:hidden">New</span>
          </Button>
        </div>
      </div>

      {/* 顶部横幅：告诉用户“为什么会慢/是否仍在补全”，避免误以为没数据 */}
      {syncingMyPools ? (
        <div className="rounded-xl border border-border-primary bg-bg-tertiary px-4 py-3 text-xs">
          <div className="text-white font-bold">正在扫描并补全您的仓位…</div>
          <div className="text-text-secondary mt-1 leading-relaxed">
            链上仓位需要读取多个合约（公共 RPC 可能限流/抖动），因此<strong>可能需要 10–60 秒</strong>。
            如果你刚刚添加/移除了流动性，建议稍等片刻或点击右上角“刷新”。
          </div>
        </div>
      ) : null}

      {/*
        注意：这里展示的是“我的仓位”(LP) 数据，需要读链上 balanceOf
        所以用 loadingMyPools 控制 Loading，避免先显示“暂无”，几秒后又出现数据
      */}
      {loadingMyPools || !myPoolsInitialized ? (
        <div className="flex justify-center py-16">
          <Loading size="lg" text="正在从链上加载仓位（可能需要较长时间）..." />
        </div>
      ) : myPools.length === 0 ? (
        <Card className="text-center py-10">
          <p className="text-text-secondary mb-2">暂无流动性头寸</p>
          <p className="text-text-tertiary text-xs mb-4">创建一个新的 Position 来开始赚取手续费</p>
          <Button variant="primary" onClick={() => navigate('/add-liquidity')}>
            创建 Position
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          {myPools.map((pool) => {
            const tvl = calculateTVL(pool);
            const userShare = pool.userShare || 0;
            const userValue = tvl * userShare / 100;

            return (
              <Card key={pool.address} className="border border-border-primary">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-white font-bold text-lg truncate">
                      {pool.token0.symbol}/{pool.token1.symbol}
                    </div>
                    <div className="text-text-tertiary text-xs mt-1 truncate" title={pool.address}>
                      {pool.address}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-nowrap shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="whitespace-nowrap"
                      onClick={() => navigate(`/pool/${pool.address}`)}
                    >
                      查看
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="whitespace-nowrap"
                      onClick={() => navigate(`/remove-liquidity/${pool.address}`)}
                    >
                      移除
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-text-secondary">我的份额</span>
                    <span className="text-white font-bold">{formatPercentage(userShare, 4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">估算价值</span>
                    <span className="text-accent-gold font-bold">${formatLargeNumber(userValue)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">LP 余额</span>
                    <span className="text-white font-bold">
                      {formatTokenAmount(pool.userBalance || 0n, 18, 6)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-secondary">TVL(估)</span>
                    <span className="text-white font-bold">${formatLargeNumber(tvl)}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}


