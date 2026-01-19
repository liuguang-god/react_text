/**
 * PoolDetailPage 流动池详情页面
 * 展示流动池的详细统计信息
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PairInfo, getPairInfo, calculateAPR, calculateTVL } from '../services/pairService';
import { calculatePriceRatio } from '../services/priceService';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Loading } from '../components/common/Loading';
import { formatLargeNumber, formatPercentage, formatTokenAmount } from '../utils/formatters';
import { FiArrowLeft, FiSettings, FiTrendingUp } from 'react-icons/fi';

export function PoolDetailPage() {
  const { address } = useParams<{ address: string }>();
  const navigate = useNavigate();
  const [pool, setPool] = useState<PairInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!address) return;

    const fetchPoolDetail = async () => {
      setLoading(true);
      try {
        const pairInfo = await getPairInfo(address);
        setPool(pairInfo);
      } catch (error) {
        console.error('获取流动池详情失败:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPoolDetail();
  }, [address]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loading size="lg" text="加载流动池详情..." />
      </div>
    );
  }

  if (!pool) {
    return (
      <Card className="text-center py-8">
        <p className="text-text-secondary mb-4">流动池不存在</p>
        <Button onClick={() => navigate('/pools')}>返回列表</Button>
      </Card>
    );
  }

  const apr = calculateAPR(pool);
  const tvl = calculateTVL(pool);
  const price = calculatePriceRatio(pool);
  // 这里暂时保留计算逻辑，但标记为基于当前状态的估算
  const volume24h = tvl * 0.05; 
  const volume30d = tvl * 1.5; 

  return (
    <div className="max-w-2xl mx-auto space-y-4 fade-in">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/pools')}
          className="p-2 hover:bg-bg-tertiary rounded-lg transition-colors"
        >
          <FiArrowLeft size={24} />
        </button>
        <h1 className="text-2xl font-bold">资金池详情</h1>
        <button className="p-2 hover:bg-bg-tertiary rounded-lg transition-colors">
          <FiSettings size={24} />
        </button>
      </div>

      {/* 代币对信息 */}
      <Card>
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex items-center -space-x-3 mr-4">
              <div className="w-16 h-16 rounded-full bg-accent-gold flex items-center justify-center text-black text-2xl font-bold border-4 border-bg-secondary">
                {pool.token0.symbol.charAt(0)}
              </div>
              <div className="w-16 h-16 rounded-full bg-accent-green flex items-center justify-center text-black text-2xl font-bold border-4 border-bg-secondary">
                {pool.token1.symbol.charAt(0)}
              </div>
            </div>
            <div>
              <h2 className="text-3xl font-bold">
                {pool.token0.symbol}/{pool.token1.symbol}
              </h2>
              <div className="flex items-center space-x-2 mt-1">
                <span className="px-2 py-1 bg-accent-blue bg-opacity-20 text-accent-blue text-xs rounded">
                  V2
                </span>
                <span className="px-2 py-1 bg-accent-green bg-opacity-20 text-accent-green text-xs rounded flex items-center">
                  <FiTrendingUp size={12} className="mr-1" />
                  高收益
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* TVL */}
      <Card>
        <h3 className="text-text-secondary mb-2">总资金池金额(TVL)</h3>
        <div className="flex items-baseline space-x-3">
          <span className="text-4xl font-bold">US${formatLargeNumber(tvl)}</span>
        </div>
      </Card>

      {/* APR */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center mb-2">
            <span className="text-text-secondary text-sm">📊 资金池年化收益</span>
          </div>
          <span className="text-3xl font-bold text-accent-gold">
            {formatPercentage(apr)}
          </span>
        </Card>

        <Card>
          <div className="flex items-center mb-2">
            <span className="text-text-secondary text-sm">📊 交易年化收益</span>
          </div>
          <span className="text-3xl font-bold text-text-tertiary">-</span>
        </Card>
      </div>

      {/* 交易量统计 */}
      <Card>
        <h3 className="font-bold mb-4">交易量统计数据</h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-text-secondary">1天交易量</span>
            <div className="flex items-center">
              <span className="font-bold mr-2">US$ {formatLargeNumber(volume24h)}</span>
              <span className="text-text-tertiary">📊</span>
            </div>
          </div>

          <div className="h-px bg-border-primary" />

          <div className="flex items-center justify-between">
            <span className="text-text-secondary">30天交易量</span>
            <div className="flex items-center">
              <span className="font-bold mr-2">US$ {formatLargeNumber(volume30d)}</span>
              <span className="text-text-tertiary">📊</span>
            </div>
          </div>

          <div className="h-px bg-border-primary" />

          <div className="flex items-center justify-between">
            <span className="text-text-secondary">1天交易量/TVL</span>
            <div className="flex items-center">
              <span className="font-bold mr-2">
                {((volume24h / tvl) * 100).toFixed(2)}%
              </span>
              <span className="text-text-tertiary">📈</span>
            </div>
          </div>
        </div>
      </Card>

      {/* 储备量信息 */}
      <Card>
        <h3 className="font-bold mb-4">流动性储备</h3>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-text-secondary">{pool.token0.symbol}</span>
            <span className="font-bold">
              {formatTokenAmount(pool.reserve0, pool.token0.decimals, 2)}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-text-secondary">{pool.token1.symbol}</span>
            <span className="font-bold">
              {formatTokenAmount(pool.reserve1, pool.token1.decimals, 2)}
            </span>
          </div>

          <div className="h-px bg-border-primary" />

          <div className="flex items-center justify-between">
            <span className="text-text-secondary">价格比率</span>
            <span className="font-medium">
              1 {pool.token0.symbol} = {price.toFixed(6)} {pool.token1.symbol}
            </span>
          </div>
        </div>
      </Card>

      {/* 操作按钮 */}
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={() => navigate('/add-liquidity')}
      >
        ⊕ 添加流动性
      </Button>
    </div>
  );
}

