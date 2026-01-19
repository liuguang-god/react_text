/**
 * PoolCard 流动池卡片组件
 * 展示单个流动池的信息
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PairInfo, calculateAPR, calculateTVL } from '../../services/pairService';
import { Card } from '../common/Card';
import { formatLargeNumber, formatPercentage } from '../../utils/formatters';

interface PoolCardProps {
  pool: PairInfo;
}

export function PoolCard({ pool }: PoolCardProps) {
  const navigate = useNavigate();
  const apr = calculateAPR(pool);
  const tvl = calculateTVL(pool);

  // 模拟数据以匹配原型图
  const isPositiveAPR = Math.random() > 0.3;
  const rewardAPR = isPositiveAPR ? 3.66 : -3.66;
  const vol1d = tvl * 0.01;
  const vol30d = tvl * 0.3;
  const volRatio = 0.08;

  return (
    <Card 
      hoverable 
      onClick={() => navigate(`/pool/${pool.address}`)}
      className="cursor-pointer bg-bg-secondary border-border-primary hover:border-accent-blue transition-all"
    >
      {/* 代币对和版本 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          {/* 代币图标重叠显示 */}
          <div className="flex items-center -space-x-2">
            <div className="w-9 h-9 rounded-full bg-accent-gold flex items-center justify-center text-black font-bold border-2 border-bg-secondary">
              {pool.token0.symbol.charAt(0)}
            </div>
            <div className="w-9 h-9 rounded-full bg-accent-green flex items-center justify-center text-black font-bold border-2 border-bg-secondary">
              {pool.token1.symbol.charAt(0)}
            </div>
          </div>
          
          {/* 代币对名称 */}
          <div className="ml-3 flex items-center space-x-2">
            <h3 className="font-bold text-lg text-white">
              {pool.token0.symbol}/{pool.token1.symbol}
            </h3>
            <span className="px-1.5 py-0.5 bg-accent-blue bg-opacity-90 text-white text-[10px] font-bold rounded">
              V2
            </span>
            <span className="text-text-tertiary text-xs">0.3%</span>
          </div>
        </div>

        {/* APR 显示 */}
        <div className="text-right">
          <div className="text-text-tertiary text-[10px] font-bold">资金池APR</div>
          <div className="text-accent-gold font-bold text-lg">
            {formatPercentage(apr)}
          </div>
        </div>
      </div>

      {/* 详细数据网格 */}
      <div className="grid grid-cols-2 gap-y-3 mb-4">
        <div>
          <div className="text-text-tertiary text-[10px] font-bold">TVL:</div>
          <div className="text-white font-bold text-sm">US${formatLargeNumber(tvl)}</div>
        </div>
        <div>
          <div className="text-text-tertiary text-[10px] font-bold">奖励APR:</div>
          <div className={`font-bold text-sm ${rewardAPR >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
            {rewardAPR >= 0 ? '+' : ''}{rewardAPR}%
          </div>
        </div>
        <div>
          <div className="text-text-tertiary text-[10px] font-bold">1天交易量 :</div>
          <div className="text-white font-bold text-sm">US${formatLargeNumber(vol1d)}</div>
        </div>
        <div>
          <div className="text-text-tertiary text-[10px] font-bold">30天交易量 :</div>
          <div className="text-white font-bold text-sm">US${formatLargeNumber(vol30d)}</div>
        </div>
      </div>

      {/* 底部比例条 */}
      <div className="flex items-center justify-between">
        <div className="text-text-tertiary text-[10px] font-bold">1天交易量/TVL:</div>
        <div className="flex items-center space-x-2 flex-1 ml-4">
          <div className="h-1.5 bg-bg-tertiary rounded-full flex-1 overflow-hidden">
            <div 
              className="h-full bg-accent-blue rounded-full" 
              style={{ width: `${volRatio * 100}%` }}
            />
          </div>
          <span className="text-white font-bold text-xs">{volRatio}</span>
        </div>
      </div>
    </Card>
  );
}

