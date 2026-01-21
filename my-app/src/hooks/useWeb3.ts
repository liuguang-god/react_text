/**
 * useWeb3 自定义 Hook
 * 提供便捷的 Web3 功能访问
 */

import { useWeb3Context } from '../contexts/Web3Context';
import { useNetwork } from './useNetwork';

/**
 * Web3 Hook
 * 提供钱包连接、账户信息等功能
 */
export function useWeb3() {
  const context = useWeb3Context();
  const { network } = useNetwork();

  /**
   * 检查是否在正确的网络上
   */
  const isCorrectNetwork = context.chainId === network.chain.chainId;

  /**
   * 获取网络名称
   */
  const networkName = context.chainId === network.chain.chainId
    ? network.name
    : context.chainId
    ? `Chain ID: ${context.chainId}`
    : 'Unknown';

  return {
    // 状态
    accounts: context.accounts,
    account: context.account,
    chainId: context.chainId,
    balance: context.balance,
    isConnecting: context.isConnecting,
    isConnected: context.isConnected,
    error: context.error,
    isCorrectNetwork,
    networkName,

    // 方法
    connect: context.connect,
    disconnect: context.disconnect,
    switchNetwork: context.switchNetwork,
    selectAccount: context.selectAccount,
    refreshAccounts: context.refreshAccounts,
    clearError: context.clearError
  };
}

