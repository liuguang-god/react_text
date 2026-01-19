/**
 * 数据格式化工具函数
 * 用于格式化地址、数字、日期等数据
 */

import { ethers } from 'ethers';

/**
 * 格式化钱包地址（缩短显示）
 * @param address 完整地址
 * @param startLength 开头保留长度
 * @param endLength 结尾保留长度
 * @returns 格式化后的地址，如 "0x1234...5678"
 */
export function formatAddress(
  address: string,
  startLength: number = 6,
  endLength: number = 4
): string {
  if (!address) return '';
  if (address.length < startLength + endLength) return address;
  
  return `${address.slice(0, startLength)}...${address.slice(-endLength)}`;
}

/**
 * 格式化代币数量
 * @param value 数量值（BigInt或string）
 * @param decimals 代币精度
 * @param displayDecimals 显示的小数位数
 * @returns 格式化后的数量字符串
 */
export function formatTokenAmount(
  value: bigint | string,
  decimals: number = 18,
  displayDecimals: number = 6
): string {
  try {
    const formatted = ethers.formatUnits(value, decimals);
    const num = parseFloat(formatted);
    
    // 如果数量很小，使用科学计数法
    if (num > 0 && num < 0.000001) {
      return num.toExponential(2);
    }
    
    // 格式化为指定小数位
    return parseFloat(num.toFixed(displayDecimals)).toString();
  } catch (error) {
    console.error('格式化代币数量失败:', error);
    return '0';
  }
}

/**
 * 格式化USD金额
 * @param value 金额值
 * @param showSymbol 是否显示美元符号
 * @returns 格式化后的金额，如 "$1,234.56"
 */
export function formatUSD(value: number | string, showSymbol: boolean = true): string {
  try {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    
    if (isNaN(num)) return showSymbol ? '$0.00' : '0.00';
    
    // 格式化为带千位分隔符的数字
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
    
    return showSymbol ? `$${formatted}` : formatted;
  } catch (error) {
    console.error('格式化USD金额失败:', error);
    return showSymbol ? '$0.00' : '0.00';
  }
}

/**
 * 格式化大数字（K, M, B表示）
 * @param value 数字值
 * @param decimals 小数位数
 * @returns 格式化后的字符串，如 "1.23M"
 */
export function formatLargeNumber(value: number, decimals: number = 2): string {
  if (value >= 1e9) {
    return (value / 1e9).toFixed(decimals) + 'B';
  }
  if (value >= 1e6) {
    return (value / 1e6).toFixed(decimals) + 'M';
  }
  if (value >= 1e3) {
    return (value / 1e3).toFixed(decimals) + 'K';
  }
  return value.toFixed(decimals);
}

/**
 * 格式化百分比
 * @param value 百分比值（0-100）
 * @param decimals 小数位数
 * @param showSymbol 是否显示百分号
 * @returns 格式化后的百分比，如 "12.34%"
 */
export function formatPercentage(
  value: number,
  decimals: number = 2,
  showSymbol: boolean = true
): string {
  const formatted = value.toFixed(decimals);
  return showSymbol ? `${formatted}%` : formatted;
}

/**
 * 格式化时间戳为相对时间
 * @param timestamp 时间戳（秒或毫秒）
 * @returns 相对时间字符串，如 "2小时前"
 */
export function formatTimeAgo(timestamp: number): string {
  // 确保时间戳是毫秒
  const time = timestamp < 1e12 ? timestamp * 1000 : timestamp;
  const now = Date.now();
  const diff = now - time;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}天前`;
  if (hours > 0) return `${hours}小时前`;
  if (minutes > 0) return `${minutes}分钟前`;
  return '刚刚';
}

/**
 * 解析代币输入值为 BigInt
 * @param value 输入的字符串值
 * @param decimals 代币精度
 * @returns BigInt 值
 */
export function parseTokenAmount(value: string, decimals: number = 18): bigint {
  try {
    if (!value || value === '') return 0n;
    return ethers.parseUnits(value, decimals);
  } catch (error) {
    console.error('解析代币数量失败:', error);
    return 0n;
  }
}

/**
 * 检查地址是否有效
 * @param address 地址字符串
 * @returns 是否为有效地址
 */
export function isValidAddress(address: string): boolean {
  try {
    return ethers.isAddress(address);
  } catch {
    return false;
  }
}

/**
 * 格式化交易哈希为区块浏览器链接
 * @param txHash 交易哈希
 * @param explorerUrl 区块浏览器URL
 * @returns 完整的交易链接
 */
export function formatTxHashLink(
  txHash: string,
  explorerUrl: string = 'https://testnet.bscscan.com'
): string {
  return `${explorerUrl}/tx/${txHash}`;
}

/**
 * 格式化地址为区块浏览器链接
 * @param address 地址
 * @param explorerUrl 区块浏览器URL
 * @returns 完整的地址链接
 */
export function formatAddressLink(
  address: string,
  explorerUrl: string = 'https://testnet.bscscan.com'
): string {
  return `${explorerUrl}/address/${address}`;
}

