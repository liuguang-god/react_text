/**
 * 代币服务
 * 提供代币信息查询和管理功能
 */

import { getContract, callContractMethod } from './contractService';
import { getReadProvider } from './web3Service';
import { ERC20_ABI } from '../utils/contracts';
import type { Token } from '../utils/predefinedTokens';
import { getImportedTokens, addImportedToken as saveImportedToken } from './storageService';
import { normalizeAddress } from '../utils/address';
import { getActiveNetworkId, getActiveNetwork } from './networkService';

// 代币信息几乎不变：用内存缓存显著减少 RPC 请求（避免触发 rate limit）
const tokenInfoCache = new Map<string, { token: Token; ts: number }>();
const tokenInfoInflight = new Map<string, Promise<Token | null>>();
const isContractCache = new Map<string, { isContract: boolean; ts: number }>();
// 缓存 24 小时（可按需调小/调大）
const TOKEN_INFO_TTL_MS = 24 * 60 * 60 * 1000;

function isBadDataEmptyResult(error: any): boolean {
  const code = error?.code;
  const msg = String(error?.message || '');
  // ethers v6: could not decode result data (value="0x", ...), code=BAD_DATA
  return code === 'BAD_DATA' || msg.includes('could not decode result data') || msg.includes('BAD_DATA');
}

async function isContractAddress(cacheKey: string, address: string): Promise<boolean> {
  const cached = isContractCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < TOKEN_INFO_TTL_MS) return cached.isContract;

  try {
    const code = await getReadProvider().getCode(address);
    const ok = !!code && code !== '0x';
    isContractCache.set(cacheKey, { isContract: ok, ts: Date.now() });
    return ok;
  } catch {
    // getCode 失败时不做强判断，交给后续调用处理
    return true;
  }
}

async function safeReadString(contract: any, method: 'name' | 'symbol'): Promise<string | null> {
  try {
    const v = await callContractMethod(contract, method);
    return typeof v === 'string' && v.length > 0 ? v : null;
  } catch (e) {
    // 非标准 ERC20 / 非合约地址：不要刷屏报错，直接降级
    if (isBadDataEmptyResult(e)) return null;
    throw e;
  }
}

async function safeReadDecimals(contract: any): Promise<number | null> {
  try {
    const v = await callContractMethod(contract, 'decimals');
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  } catch (e) {
    if (isBadDataEmptyResult(e)) return null;
    throw e;
  }
}

/**
 * 获取代币信息
 * @param address 代币合约地址
 * @returns 代币信息
 */
export async function getTokenInfo(address: string): Promise<Token | null> {
  const networkId = getActiveNetworkId();
  const normalized = normalizeAddress(address);
  const cacheKey = `${networkId}:${normalized.toLowerCase()}`;

  // 1) 命中缓存直接返回
  const cached = tokenInfoCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < TOKEN_INFO_TTL_MS) {
    return cached.token;
  }

  // 2) 去重：同一个地址并发只发一次 RPC
  const inflight = tokenInfoInflight.get(cacheKey);
  if (inflight) return inflight;

  // 3) 先判断是否合约地址（非合约 => eth_call 返回 0x，解码必炸）
  const isContract = await isContractAddress(cacheKey, normalized);
  if (!isContract) {
    console.warn('该地址不是合约（可能未部署或输入错误），跳过读取代币信息:', normalized);
    return null;
  }

  const contract = getContract(normalized, ERC20_ABI);
  if (!contract) return null;

  const task = (async () => {
    try {
      // 统一走 callContractMethod：复用“限流重试 + 轮换 RPC”逻辑
      const [name, symbol, decimals] = await Promise.all([
        safeReadString(contract, 'name'),
        safeReadString(contract, 'symbol'),
        safeReadDecimals(contract)
      ]);

      const token: Token = {
        address: normalized,
        // 非标准 ERC20 时做降级，避免整个页面报错/池子无法展示
        name: name || `Unknown Token (${normalized.slice(0, 6)}...)`,
        symbol: symbol || 'UNKNOWN',
        decimals: decimals ?? 18,
        isPredefined: false
      };

      tokenInfoCache.set(cacheKey, { token, ts: Date.now() });
      return token;
    } catch (error) {
      // 这里保留 error 日志，但不要刷屏（非标准 token 会较常见）
      console.warn('获取代币信息失败（已降级/跳过）:', normalized, error);
      return null;
    } finally {
      tokenInfoInflight.delete(cacheKey);
    }
  })();

  tokenInfoInflight.set(cacheKey, task);
  return task;
}

/**
 * 获取代币余额
 * @param tokenAddress 代币合约地址
 * @param userAddress 用户地址
 * @returns 余额
 */
export async function getTokenBalance(
  tokenAddress: string,
  userAddress: string
): Promise<bigint> {
  const contract = getContract(normalizeAddress(tokenAddress), ERC20_ABI);
  if (!contract) return 0n;

  try {
    return await callContractMethod(contract, 'balanceOf', [normalizeAddress(userAddress)]);
  } catch (error) {
    console.error('获取代币余额失败:', error);
    return 0n;
  }
}

/**
 * 获取代币授权额度
 * @param tokenAddress 代币合约地址
 * @param ownerAddress 所有者地址
 * @param spenderAddress 被授权者地址
 * @returns 授权额度
 */
export async function getTokenAllowance(
  tokenAddress: string,
  ownerAddress: string,
  spenderAddress: string
): Promise<bigint> {
  const contract = getContract(normalizeAddress(tokenAddress), ERC20_ABI);
  if (!contract) return 0n;

  try {
    return await callContractMethod(contract, 'allowance', [
      normalizeAddress(ownerAddress),
      normalizeAddress(spenderAddress)
    ]);
  } catch (error) {
    console.error('获取授权额度失败:', error);
    return 0n;
  }
}

/**
 * 获取所有代币列表（预定义 + 导入的）
 * @returns 代币列表
 */
export function getAllTokens(): Token[] {
  const net = getActiveNetwork();
  const imported = getImportedTokens();
  return [...net.predefinedTokens, ...imported];
}

/**
 * 添加导入的代币
 * @param token 代币信息
 */
export function addImportedToken(token: Token): void {
  saveImportedToken(token);
}

