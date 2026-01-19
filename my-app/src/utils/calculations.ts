/**
 * 计算工具函数
 * 用于流动性、价格等相关计算
 */

/**
 * 计算给定数量的另一个代币数量（基于储备量）
 * @param amountA 代币A的数量
 * @param reserveA 代币A的储备量
 * @param reserveB 代币B的储备量
 * @returns 代币B的数量
 */
export function calculateTokenAmount(
  amountA: bigint,
  reserveA: bigint,
  reserveB: bigint
): bigint {
  if (reserveA === 0n || amountA === 0n) return 0n;
  return (amountA * reserveB) / reserveA;
}

/**
 * 计算价格比率
 * @param reserve0 代币0的储备量
 * @param reserve1 代币1的储备量
 * @param decimals0 代币0的精度
 * @param decimals1 代币1的精度
 * @returns 价格比率
 */
export function calculatePrice(
  reserve0: bigint,
  reserve1: bigint,
  decimals0: number,
  decimals1: number
): number {
  if (reserve0 === 0n) return 0;
  
  const r0 = Number(reserve0) / Math.pow(10, decimals0);
  const r1 = Number(reserve1) / Math.pow(10, decimals1);
  
  return r1 / r0;
}

/**
 * 计算滑点后的最小数量
 * @param amount 原始数量
 * @param slippagePercent 滑点百分比（如0.5表示0.5%）
 * @returns 最小接受数量
 */
export function calculateMinAmount(amount: bigint, slippagePercent: number): bigint {
  const slippage = BigInt(Math.floor(slippagePercent * 100));
  return (amount * (10000n - slippage)) / 10000n;
}

/**
 * 计算份额占比
 * @param userLiquidity 用户的LP代币数量
 * @param totalLiquidity 总LP代币数量
 * @returns 份额百分比（0-100）
 */
export function calculateSharePercentage(
  userLiquidity: bigint,
  totalLiquidity: bigint
): number {
  if (totalLiquidity === 0n) return 0;
  return (Number(userLiquidity) / Number(totalLiquidity)) * 100;
}

/**
 * 计算年化收益率（APR）
 * @param feeRevenue24h 24小时手续费收入
 * @param tvl 总锁仓价值
 * @returns APR百分比
 */
export function calculateAPR(feeRevenue24h: number, tvl: number): number {
  if (tvl === 0) return 0;
  return (feeRevenue24h * 365 / tvl) * 100;
}

/**
 * 计算交易后的输出数量（考虑0.25%手续费）
 * @param amountIn 输入数量
 * @param reserveIn 输入代币储备量
 * @param reserveOut 输出代币储备量
 * @returns 输出数量
 */
export function calculateAmountOut(
  amountIn: bigint,
  reserveIn: bigint,
  reserveOut: bigint
): bigint {
  if (amountIn === 0n || reserveIn === 0n || reserveOut === 0n) return 0n;
  
  // 手续费后的输入数量（扣除0.25%）
  const amountInWithFee = amountIn * 9975n;
  const numerator = amountInWithFee * reserveOut;
  const denominator = (reserveIn * 10000n) + amountInWithFee;
  
  return numerator / denominator;
}

/**
 * 计算达到目标输出所需的输入数量
 * @param amountOut 目标输出数量
 * @param reserveIn 输入代币储备量
 * @param reserveOut 输出代币储备量
 * @returns 所需输入数量
 */
export function calculateAmountIn(
  amountOut: bigint,
  reserveIn: bigint,
  reserveOut: bigint
): bigint {
  if (amountOut === 0n || reserveIn === 0n || reserveOut === 0n) return 0n;
  if (amountOut >= reserveOut) return 0n; // 输出不能超过储备
  
  const numerator = reserveIn * amountOut * 10000n;
  const denominator = (reserveOut - amountOut) * 9975n;
  
  return numerator / denominator + 1n;
}

/**
 * 计算价格影响
 * @param amountIn 输入数量
 * @param reserveIn 输入代币储备量
 * @param reserveOut 输出代币储备量
 * @returns 价格影响百分比
 */
export function calculatePriceImpact(
  amountIn: bigint,
  reserveIn: bigint,
  reserveOut: bigint
): number {
  if (reserveIn === 0n || reserveOut === 0n) return 0;
  
  const amountOut = calculateAmountOut(amountIn, reserveIn, reserveOut);
  
  // 当前价格
  const currentPrice = Number(reserveOut) / Number(reserveIn);
  // 执行后价格
  const newReserveIn = reserveIn + amountIn;
  const newReserveOut = reserveOut - amountOut;
  const executionPrice = Number(amountOut) / Number(amountIn);
  
  // 价格影响 = (执行价格 - 当前价格) / 当前价格 * 100
  return Math.abs((executionPrice - currentPrice) / currentPrice) * 100;
}

