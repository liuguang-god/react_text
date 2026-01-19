/**
 * 预定义代币列表
 * 多链版本：根据当前选中网络提供对应代币地址
 */

export type { Token } from './tokenTypes';

import type { NetworkId } from './networks';
import { NETWORKS } from './networks';

/**
 * 根据地址获取代币信息
 * @param address 代币合约地址
 * @returns 代币信息或undefined
 */
export function getTokenByAddress(address: string, networkId: NetworkId): Token | undefined {
  return NETWORKS[networkId].predefinedTokens.find(
    token => token.address.toLowerCase() === address.toLowerCase()
  );
}

/**
 * 根据符号获取代币信息
 * @param symbol 代币符号
 * @returns 代币信息或undefined
 */
export function getTokenBySymbol(symbol: string, networkId: NetworkId): Token | undefined {
  return NETWORKS[networkId].predefinedTokens.find(
    token => token.symbol.toLowerCase() === symbol.toLowerCase()
  );
}

/**
 * 搜索代币（按名称或符号）
 * @param query 搜索关键词
 * @returns 匹配的代币列表
 */
export function searchTokens(query: string, networkId: NetworkId): Token[] {
  const lowerQuery = query.toLowerCase();
  return NETWORKS[networkId].predefinedTokens.filter(
    token =>
      token.symbol.toLowerCase().includes(lowerQuery) ||
      token.name.toLowerCase().includes(lowerQuery) ||
      token.address.toLowerCase().includes(lowerQuery)
  );
}

