/**
 * Web3 上下文
 * 管理钱包连接状态、账户信息和网络状态
 */

import { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import {
  isMetaMaskInstalled,
  requestAccounts,
  getAccounts,
  getChainId,
  switchToActiveNetwork,
  getBalance,
  onAccountsChanged,
  onChainChanged
} from '../services/web3Service';
import { getActiveNetwork, subscribeActiveNetwork } from '../services/networkService';

// Web3 状态接口
interface Web3State {
  account: string | null;
  chainId: number | null;
  balance: bigint;
  isConnecting: boolean;
  isConnected: boolean;
  error: string | null;
}

// Web3 上下文类型
interface Web3ContextType extends Web3State {
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: () => Promise<void>;
  clearError: () => void;
}

// Action 类型
type Web3Action =
  | { type: 'CONNECTING' }
  | { type: 'CONNECTED'; payload: { account: string; chainId: number; balance: bigint } }
  | { type: 'DISCONNECTED' }
  | { type: 'CHAIN_CHANGED'; payload: number }
  | { type: 'BALANCE_UPDATED'; payload: bigint }
  | { type: 'ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' };

// 初始状态
const initialState: Web3State = {
  account: null,
  chainId: null,
  balance: 0n,
  isConnecting: false,
  isConnected: false,
  error: null
};

// Reducer
function web3Reducer(state: Web3State, action: Web3Action): Web3State {
  switch (action.type) {
    case 'CONNECTING':
      return { ...state, isConnecting: true, error: null };
      
    case 'CONNECTED':
      return {
        ...state,
        account: action.payload.account,
        chainId: action.payload.chainId,
        balance: action.payload.balance,
        isConnecting: false,
        isConnected: true,
        error: null
      };
      
    case 'DISCONNECTED':
      return { ...initialState };
      
    case 'CHAIN_CHANGED':
      return { ...state, chainId: action.payload };
      
    case 'BALANCE_UPDATED':
      return { ...state, balance: action.payload };
      
    case 'ERROR':
      return { ...state, isConnecting: false, error: action.payload };
      
    case 'CLEAR_ERROR':
      return { ...state, error: null };
      
    default:
      return state;
  }
}

// 创建上下文
const Web3Context = createContext<Web3ContextType | undefined>(undefined);

/**
 * Web3 Provider 组件
 */
export function Web3Provider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(web3Reducer, initialState);

  /**
   * 连接钱包
   */
  const connect = async () => {
    if (!isMetaMaskInstalled()) {
      dispatch({ type: 'ERROR', payload: '请安装 MetaMask 钱包扩展' });
      return;
    }

    dispatch({ type: 'CONNECTING' });

    try {
      // 请求账户访问权限
      const accounts = await requestAccounts();
      if (accounts.length === 0) {
        throw new Error('没有可用的账户');
      }

      const account = accounts[0];
      const chainId = await getChainId();
      const balance = await getBalance(account);

      dispatch({
        type: 'CONNECTED',
        payload: { account, chainId, balance }
      });

      // 检查是否在正确的网络上
      const targetChainId = getActiveNetwork().chain.chainId;
      if (chainId !== targetChainId) {
        // 自动切换到“当前选中网络”
        setTimeout(() => switchNetwork(), 1000);
      }
    } catch (error: any) {
      dispatch({ type: 'ERROR', payload: error.message || '连接失败' });
    }
  };

  /**
   * 断开连接
   */
  const disconnect = () => {
    dispatch({ type: 'DISCONNECTED' });
  };

  /**
   * 清除错误信息
   * 说明：用于 UI 消费错误（Toast/弹窗）后清空状态，避免“再次点击无反馈”。
   */
  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  /**
   * 切换到“当前选中网络”
   */
  const switchNetwork = async () => {
    try {
      await switchToActiveNetwork();
      const chainId = await getChainId();
      dispatch({ type: 'CHAIN_CHANGED', payload: chainId });
    } catch (error: any) {
      dispatch({ type: 'ERROR', payload: error.message || '切换网络失败' });
    }
  };

  /**
   * 更新余额
   */
  const updateBalance = async (account: string) => {
    try {
      const balance = await getBalance(account);
      dispatch({ type: 'BALANCE_UPDATED', payload: balance });
    } catch (error) {
      console.error('更新余额失败:', error);
    }
  };

  /**
   * 初始化：检查是否已连接
   */
  useEffect(() => {
    const init = async () => {
      if (!isMetaMaskInstalled()) return;

      try {
        const accounts = await getAccounts();
        if (accounts.length > 0) {
          const account = accounts[0];
          const chainId = await getChainId();
          const balance = await getBalance(account);

          dispatch({
            type: 'CONNECTED',
            payload: { account, chainId, balance }
          });
        }
      } catch (error) {
        console.error('初始化失败:', error);
      }
    };

    init();
  }, []);

  /**
   * 监听账户和链变化
   */
  useEffect(() => {
    if (!isMetaMaskInstalled()) return;

    // 监听账户变化
    const unsubscribeAccounts = onAccountsChanged(async (accounts) => {
      if (accounts.length === 0) {
        dispatch({ type: 'DISCONNECTED' });
      } else {
        const account = accounts[0];
        const chainId = await getChainId();
        const balance = await getBalance(account);
        
        dispatch({
          type: 'CONNECTED',
          payload: { account, chainId, balance }
        });
      }
    });

    // 监听链变化
    const unsubscribeChain = onChainChanged((chainId) => {
      const numericChainId = parseInt(chainId, 16);
      dispatch({ type: 'CHAIN_CHANGED', payload: numericChainId });
      
      // 刷新页面以重新加载数据
      window.location.reload();
    });

    return () => {
      unsubscribeAccounts();
      unsubscribeChain();
    };
  }, []);

  /**
   * 当“应用内选中网络”变化时：如果钱包已连接，则提示/尝试切换到该网络
   * - 交互对齐 Uniswap：用户在 UI 里切链后，钱包会弹窗要求切换网络
   */
  useEffect(() => {
    if (!isMetaMaskInstalled()) return;
    if (!state.isConnected) return;

    const unsubscribe = subscribeActiveNetwork(() => {
      // 尽量不打断用户：异步尝试切换
      switchNetwork();
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.isConnected]);

  /**
   * 定期更新余额（每60秒，减少请求频率）
   */
  useEffect(() => {
    if (!state.account) return;

    const interval = setInterval(() => {
      updateBalance(state.account!);
    }, 60000); // 改为 60 秒，减少请求频率

    return () => clearInterval(interval);
  }, [state.account]);

  const value: Web3ContextType = {
    ...state,
    connect,
    disconnect,
    switchNetwork,
    clearError
  };

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
}

/**
 * 使用 Web3 上下文的 Hook
 */
export function useWeb3Context(): Web3ContextType {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3Context 必须在 Web3Provider 内使用');
  }
  return context;
}

