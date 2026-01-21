/**
 * Toast 提示消息组件
 * 用于显示操作结果的临时提示
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';
import { addNotification } from '../../services/notificationService';

// Toast 类型
type ToastType = 'success' | 'error' | 'warning' | 'info';

// Toast 配置接口
interface ToastConfig {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
  txHash?: string;
}

// Toast Context 类型
interface ToastContextType {
  showToast: (config: Omit<ToastConfig, 'id'>) => void;
  hideToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

/**
 * Toast Provider 组件
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastConfig[]>([]);

  // 显示 Toast
  const showToast = useCallback((config: Omit<ToastConfig, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const duration = config.duration || 3000;

    setToasts((prev) => [...prev, { ...config, id }]);

    /**
     * 同步写入“应用内通知中心”（供 Header 通知按钮展示）
     * - txHash 存在：归类为 wallet（交易类通知）
     * - 否则：归类为 web3（一般提示/错误）
     *
     * 说明：无法读取 MetaMask 扩展内部通知，因此这里承接 DApp 自身事件。
     */
    try {
      addNotification({
        type: config.type,
        category: config.txHash ? 'wallet' : 'web3',
        message: config.message,
        txHash: config.txHash
      });
    } catch {
      // ignore：通知写入失败不影响 Toast 展示
    }

    // 自动隐藏
    setTimeout(() => {
      hideToast(id);
    }, duration);
  }, []);

  // 隐藏 Toast
  const hideToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      
      {/* Toast 容器 */}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} {...toast} onClose={() => hideToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/**
 * Toast 项组件
 */
function ToastItem({ type, message, txHash, onClose }: ToastConfig & { onClose: () => void }) {
  // 类型样式映射
  const typeStyles = {
    success: {
      bg: 'bg-accent-green',
      icon: <FiCheckCircle size={20} />
    },
    error: {
      bg: 'bg-accent-red',
      icon: <FiAlertCircle size={20} />
    },
    warning: {
      bg: 'bg-accent-gold',
      icon: <FiAlertCircle size={20} />
    },
    info: {
      bg: 'bg-accent-blue',
      icon: <FiInfo size={20} />
    }
  };

  const style = typeStyles[type];

  return (
    <div
      className={`
        ${style.bg} text-white px-4 py-3 rounded-lg shadow-lg
        min-w-[300px] max-w-md slide-up flex items-start
      `}
    >
      <div className="mr-3 mt-0.5">{style.icon}</div>
      
      <div className="flex-1">
        <p className="font-medium">{message}</p>
        
        {txHash && (
          <a
            href={`https://testnet.bscscan.com/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm underline mt-1 block hover:opacity-80"
          >
            查看交易
          </a>
        )}
      </div>
      
      <button
        onClick={onClose}
        className="ml-2 p-1 hover:bg-black hover:bg-opacity-20 rounded transition-colors"
      >
        <FiX size={18} />
      </button>
    </div>
  );
}

/**
 * 使用 Toast 的 Hook
 */
export function useToast(): ToastContextType {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast 必须在 ToastProvider 内使用');
  }
  return context;
}

