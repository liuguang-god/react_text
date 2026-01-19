/**
 * Uniswap V2 SDK 计算服务（纯计算层）
 *
 * 为什么需要它：
 * - 链上合约（Pair/Factory/Router）负责“数据与交易”
 * - SDK（@uniswap/v2-sdk）负责“价格/比例/路径/价格影响”等易出错的计算
 *
 * 说明：
 * - 本项目跑在 BSC Testnet（PancakeSwap V2 的合约），但其 AMM 模型与 Uniswap V2 完全一致
 * - 因此可以安全复用 Uniswap V2 SDK 来做本地计算（不涉及写链）
 */

import { Token as AppToken } from '../utils/predefinedTokens';
import { normalizeAddress } from '../utils/address';
import type { PairInfo } from './pairService';
import { getActiveNetwork } from './networkService';

// Uniswap SDK：Token/Amount 在 sdk-core，Pair 在 v2-sdk
import { Token as UniToken, CurrencyAmount } from '@uniswap/sdk-core';
import { Pair } from '@uniswap/v2-sdk';

/**
 * 将项目内 Token 转换为 Uniswap SDK Token
 * - 统一做 checksum，避免地址格式导致 SDK 校验失败
 */
export function toUniToken(token: AppToken): UniToken {
  const net = getActiveNetwork();
  return new UniToken(
    net.chain.chainId,
    normalizeAddress(token.address),
    token.decimals,
    token.symbol,
    token.name
  );
}

/**
 * 将 PairInfo（链上查询的储备量）转换为 Uniswap SDK Pair
 *
 * 注意：
 * - PairInfo.reserve0/reserve1 对应合约 token0/token1 顺序
 * - SDK Pair 也要求以 token0/token1 的原始顺序构造，才能保证价格计算一致
 */
export function toUniPair(pairInfo: PairInfo): Pair {
  const token0 = toUniToken(pairInfo.token0);
  const token1 = toUniToken(pairInfo.token1);

  const amount0 = CurrencyAmount.fromRawAmount(token0, pairInfo.reserve0.toString());
  const amount1 = CurrencyAmount.fromRawAmount(token1, pairInfo.reserve1.toString());

  return new Pair(amount0, amount1);
}

/**
 * 计算某个池子中“1 baseToken 等于多少 quoteToken”
 *
 * 典型用法：
 * - priceRatio = getPriceRatio(pairInfo, tokenA, tokenB)
 *   => 1 tokenA = priceRatio tokenB
 */
export function getPriceRatio(pairInfo: PairInfo, baseToken: AppToken, quoteToken: AppToken): number {
  // 任意一侧为 0，价格视为 0（避免除 0 与无意义输出）
  if (pairInfo.reserve0 === 0n || pairInfo.reserve1 === 0n) return 0;

  const pair = toUniPair(pairInfo);
  const base = toUniToken(baseToken);
  const quote = toUniToken(quoteToken);

  // Pair.priceOf(base) 返回 “另一种 token / base”
  // 这里需要确保 “另一种 token” 正好是 quote
  const other = base.equals(pair.token0) ? pair.token1 : pair.token0;
  if (!other.equals(quote)) {
    // 当前实现仅支持单池（tokenA/tokenB 就是该池的两种币）
    // 若后续要支持多跳路径（A->WBNB->B），再在这里引入 Route/Trade 即可
    throw new Error('所选代币与该流动池不匹配（不是同一个交易对）');
  }

  // toSignificant 会做 decimals 处理，避免你手写 Math.pow(10, decimals) 的重复与误差
  const ratioStr = pair.priceOf(base).toSignificant(18);
  const ratio = Number(ratioStr);
  return Number.isFinite(ratio) ? ratio : 0;
}


