/**
 * WalletButton 钱包连接按钮组件
 * 显示连接状态和账户信息
 */

import { FiLogOut } from 'react-icons/fi';
import { useWeb3 } from '../../hooks/useWeb3';
import { formatAddress } from '../../utils/formatters';
import { Button } from '../common/Button';

export function WalletButton() {
  const {
    account,
    isConnecting,
    isConnected,
    isCorrectNetwork,
    networkName,
    connect,
    disconnect,
    switchNetwork
  } = useWeb3();

  // 未连接状态
  if (!isConnected) {
    return (
      <Button
        variant="blue"
        onClick={connect}
        loading={isConnecting}
        className="px-4 py-1.5 font-bold text-sm h-9"
      >
        {isConnecting ? '...' : '连接'}
      </Button>
    );
  }

  // 网络不正确
  if (!isCorrectNetwork) {
    return (
      <Button
        variant="primary"
        onClick={switchNetwork}
        className="px-3 py-1.5 text-xs h-9"
      >
        切换网络
      </Button>
    );
  }

  // 已连接状态
  return (
    <div className="flex items-center space-x-1.5">
      {/* 网络状态（常驻显示，更贴近 Uniswap 的体验） */}
      {isCorrectNetwork ? (
        <div
          className="hidden sm:flex items-center px-2 py-1.5 bg-bg-tertiary rounded-lg border border-border-primary h-9"
          title={networkName}
        >
          <span className="font-bold text-[10px] text-white whitespace-nowrap">
            BSC Testnet
          </span>
        </div>
      ) : (
        <Button
          variant="primary"
          onClick={switchNetwork}
          className="px-3 py-1.5 text-xs h-9"
          title={`当前网络：${networkName}`}
        >
          切换网络
        </Button>
      )}

      {/* 账户地址 */}
      <div className="flex items-center px-3 py-1.5 bg-bg-tertiary rounded-lg border border-border-primary h-9">
        <span className="font-bold text-xs text-white whitespace-nowrap">
          {formatAddress(account!, 4, 4)}
        </span>
      </div>

      {/* 退出/断开连接按钮 */}
      <button
        onClick={disconnect}
        className="flex items-center justify-center w-9 h-9 bg-bg-tertiary rounded-lg border border-border-primary text-text-secondary hover:text-white transition-colors"
        title="断开连接"
      >
        <FiLogOut size={18} />
      </button>
    </div>
  );
}

