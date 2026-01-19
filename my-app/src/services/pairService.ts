/**
 * 流动池服务
 * 提供流动池数据查询和管理功能
 */

import { Contract } from 'ethers';
import { getContract, callContractMethod, multicall } from './contractService';
import { getContracts, getContractAddresses } from '../utils/contracts';
import { getTokenInfo } from './tokenService';
import { Token } from '../utils/predefinedTokens';
import { normalizeAddress } from '../utils/address';

function fallbackToken(address: string): Token {
  const normalized = normalizeAddress(address);
  return {
    address: normalized,
    symbol: 'UNKNOWN',
    name: `Unknown Token (${normalized.slice(0, 6)}...)`,
    decimals: 18,
    isPredefined: false
  };
}

// 流动池接口
export interface PairInfo {
  address: string;
  token0: Token;
  token1: Token;
  reserve0: bigint;
  reserve1: bigint;
  totalSupply: bigint;
  userBalance?: bigint;
  userShare?: number;
}

/**
 * 获取所有流动池地址
 * @param limit 限制返回的池子数量，默认 50，避免请求过多导致卡死
 * @returns 流动池地址数组
 */
export async function getAllPairs(limit: number = 50): Promise<string[]> {
  const CONTRACTS = getContracts();
  const CONTRACT_ADDRESSES = getContractAddresses();
  const factory = getContract(CONTRACT_ADDRESSES.factory, CONTRACTS.factory.abi);
  if (!factory) return [];

  try {
    // 获取流动池总数
    const length = await callContractMethod(factory, 'allPairsLength');
    const pairCount = Number(length);
    
    // 限制查询数量，避免请求过多
    const queryCount = Math.min(pairCount, limit);
    
    // 获取流动池地址（从最新开始）
    const pairs: string[] = [];
    const startIndex = Math.max(0, pairCount - queryCount); // 从最新的池子开始
    
    for (let i = startIndex; i < pairCount; i++) {
      const pairAddress = await callContractMethod(factory, 'allPairs', [i]);
      pairs.push(pairAddress);
    }
    
    return pairs;
  } catch (error) {
    console.error('获取流动池列表失败:', error);
    return [];
  }
}

/**
 * 获取流动池详细信息
 * @param pairAddress 流动池合约地址
 * @param userAddress 用户地址（可选，用于查询用户份额）
 * @returns 流动池信息
 */
export async function getPairInfo(
  pairAddress: string,
  userAddress?: string
): Promise<PairInfo | null> {
  const CONTRACTS = getContracts();
  const pair = getContract(pairAddress, CONTRACTS.pair.abi);
  if (!pair) return null;

  try {
    // 批量获取流动池基础信息
    const [token0Address, token1Address, reserves, totalSupply] = await Promise.all([
      callContractMethod(pair, 'token0'),
      callContractMethod(pair, 'token1'),
      callContractMethod(pair, 'getReserves'),
      callContractMethod(pair, 'totalSupply')
    ]);

    // 获取代币信息
    const [token0Info, token1Info] = await Promise.all([
      getTokenInfo(token0Address),
      getTokenInfo(token1Address)
    ]);

    // 某些 token 可能不是标准 ERC20（或 RPC 抖动导致读取失败）
    // 为了避免整个池子列表“全空/刷屏”，这里使用占位 token 继续展示池子基础信息
    const token0 = token0Info || fallbackToken(token0Address);
    const token1 = token1Info || fallbackToken(token1Address);

    // 构建基础信息
    const pairInfo: PairInfo = {
      address: pairAddress,
      token0,
      token1,
      reserve0: reserves[0],
      reserve1: reserves[1],
      totalSupply
    };

    // 如果提供了用户地址，获取用户份额
    if (userAddress) {
      const userBalance = await callContractMethod(pair, 'balanceOf', [userAddress]);
      pairInfo.userBalance = userBalance;
      
      // 计算份额百分比
      if (totalSupply > 0n) {
        pairInfo.userShare = (Number(userBalance) / Number(totalSupply)) * 100;
      }
    }

    return pairInfo;
  } catch (error) {
    console.error('获取流动池信息失败:', error);
    return null;
  }
}

/**
 * 获取用户参与的流动池
 * @param userAddress 用户地址
 * @param limit 限制查询的池子数量，默认 100
 * @returns 用户参与的流动池列表
 */
export async function getUserPools(userAddress: string, limit: number = 100): Promise<PairInfo[]> {
  try {
    // 获取所有流动池（限制数量）
    const allPairs = await getAllPairs(limit);
    
    // 查询每个流动池的用户余额（批量查询，避免阻塞）
    const userPools: PairInfo[] = [];
    
    // 使用 Promise.all 批量查询，但限制并发数
    // 公共 RPC 很容易触发限流：降低并发，提高成功率
    const batchSize = 2; // 每次并发查询 2 个
    for (let i = 0; i < allPairs.length; i += batchSize) {
      const batch = allPairs.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(async (pairAddress) => {
          try {
            const pairInfo = await getPairInfo(pairAddress, userAddress);
            // 只保留用户有份额的流动池
            if (pairInfo && pairInfo.userBalance && pairInfo.userBalance > 0n) {
              return pairInfo;
            }
            return null;
          } catch (error) {
            console.error(`查询池子 ${pairAddress} 失败:`, error);
            return null;
          }
        })
      );
      
      userPools.push(...batchResults.filter((p): p is PairInfo => p !== null));
    }
    
    return userPools;
  } catch (error) {
    console.error('获取用户流动池失败:', error);
    return [];
  }
}

/**
 * 计算流动池的TVL（总锁仓价值）
 * 注意：这是简化版本，实际需要价格预言机
 * @param pairInfo 流动池信息
 * @returns TVL（USD）
 */
export function calculateTVL(pairInfo: PairInfo): number {
  // 简化计算：假设token0是稳定币或WBNB
  // 实际项目需要接入价格API
  const reserve0Value = Number(pairInfo.reserve0) / Math.pow(10, pairInfo.token0.decimals);
  const reserve1Value = Number(pairInfo.reserve1) / Math.pow(10, pairInfo.token1.decimals);
  
  // 假设价格为1:1（实际需要真实价格）
  return (reserve0Value + reserve1Value) * 100; // 模拟价格
}

/**
 * 计算流动池的APR（年化收益率）
 * 注意：这是模拟数据，实际需要历史交易数据
 * @param pairInfo 流动池信息
 * @returns APR百分比
 */
export function calculateAPR(pairInfo: PairInfo): number {
  // 这是模拟数据，实际需要：
  // 1. 获取24小时交易量
  // 2. 计算手续费收入（0.25%）
  // 3. 年化计算
  const tvl = calculateTVL(pairInfo);
  const volume24h = tvl * 0.1; // 假设24h交易量是TVL的10%
  const feeRevenue = volume24h * 0.0025; // 0.25%手续费
  const apr = (feeRevenue * 365 / tvl) * 100;
  
  return apr;
}

/**
 * 获取流动池的代币对
 * @param token0Address 代币0地址
 * @param token1Address 代币1地址
 * @returns 流动池地址，如果不存在返回null
 */
export async function getPairAddress(
  token0Address: string,
  token1Address: string
): Promise<string | null> {
  const CONTRACTS = getContracts();
  const CONTRACT_ADDRESSES = getContractAddresses();
  const factory = getContract(CONTRACT_ADDRESSES.factory, CONTRACTS.factory.abi);
  if (!factory) return null;

  try {
    const pairAddress = await callContractMethod(factory, 'getPair', [
      normalizeAddress(token0Address),
      normalizeAddress(token1Address)
    ]);
    
    // 如果返回零地址，说明流动池不存在
    if (pairAddress === '0x0000000000000000000000000000000000000000') {
      return null;
    }
    
    return normalizeAddress(pairAddress);
  } catch (error) {
    console.error('获取流动池地址失败:', error);
    return null;
  }
}

