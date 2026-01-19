/**
 * 输入验证工具函数
 * 用于验证用户输入的数据
 */

import { isValidAddress } from './formatters';

/**
 * 验证代币数量输入
 * @param value 输入值
 * @returns 是否为有效的数字格式
 */
export function isValidTokenAmount(value: string): boolean {
  if (!value || value === '') return false;
  
  // 只允许数字和一个小数点
  const regex = /^\d*\.?\d*$/;
  if (!regex.test(value)) return false;
  
  // 不能以多个0开头（除了0.xxx格式）
  if (value.startsWith('00')) return false;
  
  const num = parseFloat(value);
  return !isNaN(num) && num >= 0;
}

/**
 * 验证代币地址
 * @param address 地址字符串
 * @returns 是否为有效的以太坊地址
 */
export function isValidTokenAddress(address: string): boolean {
  return isValidAddress(address);
}

/**
 * 验证滑点设置
 * @param slippage 滑点百分比
 * @returns 是否在有效范围内（0-50%）
 */
export function isValidSlippage(slippage: number): boolean {
  return slippage >= 0 && slippage <= 50;
}

/**
 * 验证截止时间设置
 * @param deadline 截止时间（分钟）
 * @returns 是否在有效范围内（1-60分钟）
 */
export function isValidDeadline(deadline: number): boolean {
  return deadline >= 1 && deadline <= 60;
}

/**
 * 验证搜索关键词
 * @param query 搜索词
 * @returns 是否为有效的搜索词
 */
export function isValidSearchQuery(query: string): boolean {
  if (!query || query.trim() === '') return false;
  
  // 最少2个字符
  return query.trim().length >= 2;
}

/**
 * 清理代币数量输入
 * @param value 输入值
 * @returns 清理后的值
 */
export function sanitizeTokenAmount(value: string): string {
  // 移除非数字和小数点的字符
  let sanitized = value.replace(/[^\d.]/g, '');
  
  // 确保只有一个小数点
  const parts = sanitized.split('.');
  if (parts.length > 2) {
    sanitized = parts[0] + '.' + parts.slice(1).join('');
  }
  
  // 移除前导零（除了0.xxx格式）
  if (sanitized.startsWith('0') && !sanitized.startsWith('0.') && sanitized.length > 1) {
    sanitized = sanitized.replace(/^0+/, '');
  }
  
  return sanitized;
}

/**
 * 检查余额是否充足
 * @param amount 要花费的数量
 * @param balance 当前余额
 * @returns 余额是否充足
 */
export function hasSufficientBalance(amount: bigint, balance: bigint): boolean {
  return balance >= amount;
}

/**
 * 验证配对代币（不能相同）
 * @param tokenA 代币A地址
 * @param tokenB 代币B地址
 * @returns 是否为有效的配对
 */
export function isValidTokenPair(tokenA: string, tokenB: string): boolean {
  if (!tokenA || !tokenB) return false;
  if (!isValidAddress(tokenA) || !isValidAddress(tokenB)) return false;
  return tokenA.toLowerCase() !== tokenB.toLowerCase();
}

