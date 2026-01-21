/**
 * WalletButton 钱包连接按钮组件
 * 显示连接状态和账户信息
 */

import { useEffect, useState } from 'react';
import { FiLogOut } from 'react-icons/fi';
import { useWeb3 } from '../../hooks/useWeb3';
import { formatAddress } from '../../utils/formatters';
import { Button } from '../common/Button';
import { ConnectWalletSheet } from './ConnectWalletSheet';
import { AccountSwitchSheet } from './AccountSwitchSheet';

export function WalletButton() {
  const {
    accounts,
    account,
    isConnecting,
    isConnected,
    isCorrectNetwork,
    networkName,
    connect,
    disconnect,
    switchNetwork,
    selectAccount,
    refreshAccounts
  } = useWeb3();

  /**
   * 关键修复：
   * React Hooks（useState/useEffect）必须在组件顶层调用，不能写在 if 分支里。
   * 否则会触发 “Rendered fewer hooks than expected” 并导致页面空白。
   */
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isAccountSheetOpen, setIsAccountSheetOpen] = useState(false);

  // 连接成功后自动收起弹窗（体验更接近 Uniswap：确认后进入“已连接态”）
  useEffect(() => {
    if (isConnected) setIsSheetOpen(false);
  }, [isConnected]);

  // 打开“账户切换弹窗”时刷新一次账户列表，保证展示最新授权账户
  useEffect(() => {
    if (!isAccountSheetOpen) return;
    refreshAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAccountSheetOpen]);

  // 未连接状态
  if (!isConnected) {
    return (
      <>
        <Button
          variant="blue"
          onClick={() => setIsSheetOpen(true)}
          loading={isConnecting}
          className="px-4 py-1.5 font-bold text-sm h-9"
        >
          {isConnecting ? '...' : '连接'}
        </Button>

        <ConnectWalletSheet
          isOpen={isSheetOpen}
          onClose={() => setIsSheetOpen(false)}
          isLoading={isConnecting}
          onConfirm={() => {
            // 关键点：用户先在“底部连接弹窗”里确认，再触发真实的 MetaMask 授权
            connect();
          }}
        />
      </>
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
      <button
        type="button"
        onClick={() => setIsAccountSheetOpen(true)}
        className="flex items-center px-3 py-1.5 bg-bg-tertiary rounded-lg border border-border-primary h-9 hover:bg-opacity-80 transition-colors"
        title="点击切换账户"
      >
        <span className="font-bold text-xs text-white whitespace-nowrap">
          {formatAddress(account!, 4, 4)}
        </span>
      </button>

      {/* 退出/断开连接按钮 */}
      <button
        onClick={disconnect}
        className="flex items-center justify-center w-9 h-9 bg-bg-tertiary rounded-lg border border-border-primary text-text-secondary hover:text-white transition-colors"
        title="断开连接"
      >
        <FiLogOut size={18} />
      </button>

      {/* 账户切换（底部弹窗） */}
      {account && (
        <AccountSwitchSheet
          isOpen={isAccountSheetOpen}
          onClose={() => setIsAccountSheetOpen(false)}
          activeAccount={account}
          loading={isConnecting}
          onSelect={async (addr) => {
            /**
             * 关键点：
             * - 这里做的是“应用内当前使用账户”的切换
             * - 真实签名/交易仍由 MetaMask 弹窗确认（安全要求）
             */
            await selectAccount(addr);
          }}
        />
      )}
    </div>
  );
}

