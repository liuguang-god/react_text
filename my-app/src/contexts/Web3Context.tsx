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
  /**
   * 已授权给当前 DApp 的账户列表
   * 注意：MetaMask 出于安全考虑，DApp 只能拿到“用户授权过的账户”，并不能读取用户全部账户
   */
  accounts: string[];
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
  /**
   * 在应用内切换“当前使用账户”
   * - 会更新余额
   * - 若该账户未在授权列表中，会给出错误提示
   */
  selectAccount: (account: string) => Promise<void>;
  /**
   * 刷新已授权账户列表（用于弹窗打开时实时更新）
   */
  refreshAccounts: () => Promise<void>;
  clearError: () => void;
}

// Action 类型
type Web3Action =
  | { type: 'CONNECTING' }
  | { type: 'CONNECTED'; payload: { accounts: string[]; account: string; chainId: number; balance: bigint } }
  | { type: 'DISCONNECTED' }
  | { type: 'CHAIN_CHANGED'; payload: number }
  | { type: 'BALANCE_UPDATED'; payload: bigint }
  | { type: 'ACCOUNTS_UPDATED'; payload: string[] }
  | { type: 'ACCOUNT_SELECTED'; payload: { account: string; balance: bigint } }
  | { type: 'ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' };

// 初始状态
const initialState: Web3State = {
  accounts: [],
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
        accounts: action.payload.accounts,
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

    case 'ACCOUNTS_UPDATED':
      return { ...state, accounts: action.payload };

    case 'ACCOUNT_SELECTED':
      return { ...state, account: action.payload.account, balance: action.payload.balance };
      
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
        payload: { accounts, account, chainId, balance }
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
   * 刷新账户列表（不会主动弹出连接窗口，仅读取已授权账户）
   */
  const refreshAccounts = async () => {
    if (!isMetaMaskInstalled()) return;
    try {
      const accounts = await getAccounts();
      dispatch({ type: 'ACCOUNTS_UPDATED', payload: accounts });
    } catch {
      // ignore：读取失败不打断 UI
    }
  };

  /**
   * 在应用内切换“当前使用账户”
   * 说明：
   * - 这不会“强制切换 MetaMask 当前选中账户”（MetaMask 不允许 DApp 强制切换）
   * - 但后续我们在签名/交易时会按该地址获取 signer，从而尽可能使用用户选择的账户
   */
  const selectAccount = async (nextAccount: string) => {
    if (!isMetaMaskInstalled()) {
      dispatch({ type: 'ERROR', payload: '请安装 MetaMask 钱包扩展' });
      return;
    }

    try {
      const accounts = await getAccounts();
      dispatch({ type: 'ACCOUNTS_UPDATED', payload: accounts });

      const exists = accounts.some(a => a.toLowerCase() === nextAccount.toLowerCase());
      if (!exists) {
        throw new Error('该账户未授权给当前站点，请在 MetaMask 授权后再切换');
      }

      const balance = await getBalance(nextAccount);
      dispatch({ type: 'ACCOUNT_SELECTED', payload: { account: nextAccount, balance } });
    } catch (error: any) {
      dispatch({ type: 'ERROR', payload: error.message || '切换账户失败' });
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
            payload: { accounts, account, chainId, balance }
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
          payload: { accounts, account, chainId, balance }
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
    selectAccount,
    refreshAccounts,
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

