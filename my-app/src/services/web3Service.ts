/**
 * Web3 基础服务
 * 提供与区块链交互的基础功能
 */

import { ethers, BrowserProvider, JsonRpcProvider } from 'ethers';
import { getActiveNetwork } from './networkService';
import type { ChainConfig, NetworkId } from '../utils/networks';

/**
 * 检查是否安装了 MetaMask
 * @returns 是否安装MetaMask
 */
export function isMetaMaskInstalled(): boolean {
  return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
}

/**
 * 获取 Provider
 * @returns ethers Provider 实例
 */
export function getProvider(): BrowserProvider | null {
  if (!isMetaMaskInstalled()) {
    return null;
  }
  return new ethers.BrowserProvider(window.ethereum);
}

/**
 * 获取只读 Provider（不依赖 MetaMask 当前网络）
 * 用于查询合约数据，使页面在“未切换到 BSC 测试网”时也可正常展示列表数据。
 */
const readProviders = new Map<NetworkId, JsonRpcProvider>();
const readRpcIndexes = new Map<NetworkId, number>();

/**
 * 获取当前只读 RPC URL（用于日志/排障）
 */
export function getReadRpcUrl(): string {
  const net = getActiveNetwork();
  const idx = readRpcIndexes.get(net.id) ?? 0;
  return net.chain.rpcUrls[idx] || net.chain.rpcUrls[0];
}

/**
 * 轮换到下一个只读 RPC，并重建 Provider
 * - 用于处理公共 RPC 限流/无响应
 */
export function rotateReadProvider(): JsonRpcProvider {
  const net = getActiveNetwork();
  const currentIdx = readRpcIndexes.get(net.id) ?? 0;
  const nextIdx = (currentIdx + 1) % Math.max(1, net.chain.rpcUrls.length);
  readRpcIndexes.set(net.id, nextIdx);

  // 重建 provider（避免沿用已异常的连接/批量队列）
  const provider = new ethers.JsonRpcProvider(getReadRpcUrl(), net.chain.chainId);
  readProviders.set(net.id, provider);
  return provider;
}

/**
 * 获取只读 Provider（单例缓存）
 * - 避免每次调用都 new Provider，导致频繁 network detect + batch，从而更容易触发限流
 */
export function getReadProvider(): JsonRpcProvider {
  const net = getActiveNetwork();
  const existing = readProviders.get(net.id);
  if (existing) return existing;
  const provider = new ethers.JsonRpcProvider(getReadRpcUrl(), net.chain.chainId);
  readProviders.set(net.id, provider);
  return provider;
}

/**
 * 请求连接钱包
 * @returns 账户地址数组
 */
export async function requestAccounts(): Promise<string[]> {
  if (!isMetaMaskInstalled()) {
    throw new Error('请安装 MetaMask 钱包');
  }

  try {
    const accounts = await window.ethereum.request({
      method: 'eth_requestAccounts'
    });
    return accounts;
  } catch (error: any) {
    if (error.code === 4001) {
      throw new Error('用户拒绝连接钱包');
    }
    throw new Error('连接钱包失败');
  }
}

/**
 * 获取当前连接的账户
 * @returns 账户地址数组
 */
export async function getAccounts(): Promise<string[]> {
  if (!isMetaMaskInstalled()) {
    return [];
  }

  try {
    const accounts = await window.ethereum.request({
      method: 'eth_accounts'
    });
    return accounts;
  } catch (error) {
    console.error('获取账户失败:', error);
    return [];
  }
}

/**
 * 获取当前链ID
 * @returns 链ID
 */
export async function getChainId(): Promise<number> {
  if (!isMetaMaskInstalled()) {
    return 0;
  }

  try {
    const chainId = await window.ethereum.request({
      method: 'eth_chainId'
    });
    return parseInt(chainId, 16);
  } catch (error) {
    console.error('获取链ID失败:', error);
    return 0;
  }
}

/**
 * 切换到指定网络
 * @param chainId 目标链ID
 * @param chainConfig 链配置信息
 */
export async function switchNetwork(
  chainId: number,
  chainConfig?: ChainConfig
): Promise<void> {
  if (!isMetaMaskInstalled()) {
    throw new Error('请安装 MetaMask 钱包');
  }

  const hexChainId = '0x' + chainId.toString(16);

  try {
    // 尝试切换到目标网络
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: hexChainId }]
    });
  } catch (switchError: any) {
    // 如果网络不存在（错误码 4902），则添加网络
    if (switchError.code === 4902 && chainConfig) {
      try {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: hexChainId,
            chainName: chainConfig.chainName,
            nativeCurrency: chainConfig.nativeCurrency,
            rpcUrls: chainConfig.rpcUrls,
            blockExplorerUrls: chainConfig.blockExplorerUrls
          }]
        });
      } catch (addError) {
        throw new Error('添加网络失败');
      }
    } else {
      throw new Error('切换网络失败');
    }
  }
}

/**
 * 切换到“当前选中网络”
 */
export async function switchToActiveNetwork(): Promise<void> {
  const net = getActiveNetwork();
  await switchNetwork(net.chain.chainId, net.chain);
}

/**
 * 获取账户余额
 * @param address 账户地址
 * @returns 余额（BNB）
 */
export async function getBalance(address: string): Promise<bigint> {
  const provider = getProvider();
  if (!provider) {
    throw new Error('无法获取 Provider');
  }

  try {
    return await provider.getBalance(address);
  } catch (error) {
    console.error('获取余额失败:', error);
    return 0n;
  }
}

/**
 * 监听账户变化
 * @param callback 账户变化时的回调函数
 * @returns 取消监听的函数
 */
export function onAccountsChanged(callback: (accounts: string[]) => void): () => void {
  if (!isMetaMaskInstalled()) {
    return () => {};
  }

  const handler = (accounts: string[]) => callback(accounts);
  window.ethereum.on('accountsChanged', handler);

  return () => {
    window.ethereum.removeListener('accountsChanged', handler);
  };
}

/**
 * 监听链变化
 * @param callback 链变化时的回调函数
 * @returns 取消监听的函数
 */
export function onChainChanged(callback: (chainId: string) => void): () => void {
  if (!isMetaMaskInstalled()) {
    return () => {};
  }

  const handler = (chainId: string) => callback(chainId);
  window.ethereum.on('chainChanged', handler);

  return () => {
    window.ethereum.removeListener('chainChanged', handler);
  };
}

// 扩展 Window 接口以包含 ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

