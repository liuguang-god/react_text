/**
 * 价格服务
 * 提供价格计算和格式化功能
 */

import { PairInfo } from './pairService';
import { getPriceRatio } from './uniswapV2Service';

/**
 * 计算代币价格比率
 * @param pairInfo 流动池信息
 * @returns 价格比率（token1/token0）
 */
export function calculatePriceRatio(pairInfo: PairInfo): number {
  // 使用 Uniswap V2 SDK 计算价格：
  // - 自动处理 decimals
  // - 自动处理 token0/token1 的顺序
  // 这里保持原函数含义：返回 token1/token0（即 1 token0 = ? token1）
  try {
    return getPriceRatio(pairInfo, pairInfo.token0, pairInfo.token1);
  } catch (e) {
    console.error('SDK 计算价格失败，回退到 0:', e);
    return 0;
  }
}

/**
 * 格式化价格显示
 * @param price 价格值
 * @returns 格式化的价格字符串
 */
export function formatPrice(price: number): string {
  if (price === 0) return '0';
  if (price < 0.0001) return price.toExponential(4);
  if (price < 1) return price.toFixed(6);
  if (price < 100) return price.toFixed(4);
  return price.toFixed(2);
}

