/**
 * PoolDetailPage 流动池详情页面
 * 展示流动池的详细统计信息
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PairInfo, getPairInfo, calculateAPR, calculateTVL } from '../services/pairService';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Loading } from '../components/common/Loading';
import { formatPercentage } from '../utils/formatters';
import { FiChevronLeft, FiShare2, FiSettings, FiRefreshCcw } from 'react-icons/fi';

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

  /**
   * 原型图使用“万/亿”单位，这里只在详情页做一个轻量格式化（避免全局 formatter 改动过大）。
   * - 注意：当前项目 TVL/交易量本身还是“估算值”，后续接真实数据源即可。
   */
  const formatUSDCompactZh = (value: number): string => {
    const abs = Math.abs(value);
    const fmt = (n: number, unit: string) => {
      const s = n.toFixed(1);
      return `US$${s.endsWith('.0') ? s.slice(0, -2) : s}${unit}`;
    };
    if (abs >= 1e8) return fmt(value / 1e8, '亿');
    if (abs >= 1e4) return fmt(value / 1e4, '万');
    // 小于 1 万：保留 2 位小数（对齐 USD 常见展示）
    return `US$${value.toFixed(2)}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loading size="lg" text="加载资金池详情中（可能需要较长时间）..." />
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

  // TODO：接入真实统计数据源（graph / indexer / 后端聚合）后替换为真实值
  const tvlChangePct = 2.4;        // 原型图右侧绿色变化百分比
  const volume24h = tvl * 0.012;   // 24h 交易量（估算）
  const volume30d = tvl * 0.55;    // 30d 交易量（估算）
  const volToTvl = tvl > 0 ? (volume24h / tvl) : 0;
  const volToTvlPct = Math.max(0, Math.min(100, volToTvl * 100));

  return (
    <div className="max-w-md mx-auto fade-in pb-28">
      {/* 顶部栏：对齐原型图 */}
      <div className="flex items-center justify-between py-2">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl hover:bg-bg-tertiary transition-colors"
          aria-label="返回"
        >
          <FiChevronLeft size={22} className="text-white" />
        </button>

        <div className="text-white font-bold text-lg">资金池详情</div>

        <div className="flex items-center gap-1">
          <button
            className="p-2 rounded-xl hover:bg-bg-tertiary transition-colors"
            aria-label="分享"
            // TODO：接入分享能力（复制链接/系统分享）
          >
            <FiShare2 size={18} className="text-white" />
          </button>
          <button
            className="p-2 rounded-xl hover:bg-bg-tertiary transition-colors"
            aria-label="设置"
            // TODO：接入设置面板
          >
            <FiSettings size={18} className="text-white" />
          </button>
        </div>
      </div>

      {/* 主卡：代币对 + 标签 + TVL（对齐原型图一体卡） */}
      <Card className="rounded-3xl bg-bg-secondary border border-border-primary overflow-hidden">
        <div className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center -space-x-2 shrink-0">
                <div className="w-10 h-10 rounded-full bg-accent-gold flex items-center justify-center text-black font-extrabold border-2 border-bg-secondary text-sm">
                  {pool.token0.symbol.charAt(0)}
                </div>
                <div className="w-10 h-10 rounded-full bg-accent-green flex items-center justify-center text-black font-extrabold border-2 border-bg-secondary text-sm">
                  {pool.token1.symbol.charAt(0)}
                </div>
              </div>

              <div className="min-w-0">
                <div className="text-white font-extrabold text-xl truncate">
                  {pool.token0.symbol}/{pool.token1.symbol}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-bg-tertiary text-text-secondary border border-border-primary">
                    V2
                  </span>
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-accent-green bg-opacity-15 text-accent-green border border-accent-green border-opacity-30">
                    0.3% 费用等级
                  </span>
                </div>
              </div>
            </div>

            {/* 右侧：预留更多入口（原型图右上有功能按钮） */}
            <button
              className="p-2 rounded-xl hover:bg-bg-tertiary transition-colors text-text-secondary"
              aria-label="更多"
              // TODO：接入更多操作
            >
              <FiRefreshCcw size={16} />
            </button>
          </div>

          <div className="mt-5">
            <div className="text-text-secondary text-xs font-bold">总锁仓价值 (TVL)</div>
            <div className="flex items-baseline gap-2 mt-1">
              <div className="text-white font-extrabold text-3xl">
                {formatUSDCompactZh(tvl)}
              </div>
              <div className="text-accent-green text-sm font-bold">
                +{formatPercentage(tvlChangePct, 1)}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 两个指标卡：对齐原型图 */}
      <div className="grid grid-cols-2 gap-3 mt-3">
        <Card className="rounded-3xl bg-bg-secondary border border-border-primary p-4">
          <div className="text-text-secondary text-xs font-bold mb-2">资金池年利率</div>
          <div className="text-[#7C3AED] font-extrabold text-2xl">
            {formatPercentage(apr, 2)}
          </div>
        </Card>

        <Card className="rounded-3xl bg-bg-secondary border border-border-primary p-4">
          <div className="text-text-secondary text-xs font-bold mb-2">奖励年利率</div>
          <div className="text-text-tertiary font-extrabold text-2xl">-</div>
        </Card>
      </div>

      {/* 交易量统计卡：对齐原型图布局 */}
      <Card className="rounded-3xl bg-bg-secondary border border-border-primary p-5 mt-3">
        <div className="text-white font-extrabold text-base mb-4">交易量统计数据</div>

        <div className="space-y-4">
          {/* 原型图：左侧“标题在上/金额在下”，右侧为小图标 */}
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <div className="text-text-secondary text-xs font-bold">1天交易量</div>
              <div className="text-white font-extrabold mt-1">{formatUSDCompactZh(volume24h)}</div>
              {/* 右侧小柱状图图标（纯 CSS，避免引入图片资源） */}
            </div>
            <div className="w-9 h-7 bg-bg-tertiary rounded-lg border border-border-primary flex items-end justify-center gap-1 px-1.5 py-1 shrink-0">
              <div className="w-1.5 h-2 bg-[#4F46E5] rounded-sm" />
              <div className="w-1.5 h-4 bg-[#4F46E5] rounded-sm" />
              <div className="w-1.5 h-3 bg-[#4F46E5] rounded-sm" />
            </div>
          </div>

          <div className="h-px bg-border-primary opacity-70" />

          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <div className="text-text-secondary text-xs font-bold">30 天交易量</div>
              <div className="text-white font-extrabold mt-1">{formatUSDCompactZh(volume30d)}</div>
            </div>
            <div className="w-9 h-7 bg-bg-tertiary rounded-lg border border-border-primary flex items-end justify-center gap-1 px-1.5 py-1 opacity-70 shrink-0">
              <div className="w-1.5 h-2 bg-text-tertiary rounded-sm" />
              <div className="w-1.5 h-3 bg-text-tertiary rounded-sm" />
              <div className="w-1.5 h-1.5 bg-text-tertiary rounded-sm" />
            </div>
          </div>

          <div className="h-px bg-border-primary opacity-70" />

          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-1 text-text-secondary text-xs font-bold">
                1天交易量 / TVL
                <span className="text-text-tertiary" title="24h 交易量占 TVL 的比例">ⓘ</span>
              </div>
              <div className="text-accent-green font-extrabold mt-1">
                {/* 原型图里展示 < 0.01 的形式 */}
                {volToTvlPct < 0.01 ? '< 0.01' : volToTvlPct.toFixed(2)}
              </div>
            </div>

            {/* 右侧圆环进度（用 conic-gradient 简单实现） */}
            <div className="relative w-12 h-12">
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background: `conic-gradient(#22c55e ${volToTvlPct}%, rgba(255,255,255,0.10) 0)`
                }}
              />
              <div className="absolute inset-1.5 rounded-full bg-bg-secondary border border-border-primary flex items-center justify-center">
                <div className="text-[10px] font-extrabold text-white">
                  {Math.max(0, Math.round(volToTvlPct))}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 底部固定操作区：对齐原型图 */}
      <div className="fixed left-0 right-0 bottom-0">
        <div className="max-w-md mx-auto px-4 pb-4">
          <div className="flex items-center gap-3">
            <button
              className="flex-1 bg-white text-black font-extrabold py-3 rounded-2xl shadow-lg active:scale-[0.99] transition-transform"
              onClick={() =>
                navigate(
                  `/add-liquidity?tokenA=${encodeURIComponent(pool.token0.address)}&tokenB=${encodeURIComponent(
                    pool.token1.address
                  )}`
                )
              }
            >
              {/* 原型图：左侧“黑色圆形 + 白色加号”图标 */}
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-black mr-2 align-middle">
                <span className="text-white text-base font-extrabold leading-none -mt-px">+</span>
              </span>
              <span className="align-middle">添加流动性</span>
            </button>

            {/* 右侧圆形快捷按钮（原型图右下角） */}
            <button
              className="w-12 h-12 rounded-2xl bg-bg-secondary border border-border-primary flex items-center justify-center shadow-lg active:scale-[0.98] transition-transform"
              aria-label="快捷操作"
              // TODO：可接入 swap/快捷操作面板
              onClick={() => navigate('/add-liquidity')}
            >
              <FiRefreshCcw className="text-white" size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

