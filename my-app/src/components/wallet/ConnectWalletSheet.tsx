/**
 * ConnectWalletSheet 连接钱包提示（底部弹窗）
 * 参考：你提供的 Uniswap 连接提示（位于屏幕底部，包含站点信息 + 取消/连接）
 *
 * 说明（重要）：
 * - 真实的 MetaMask 授权窗口是浏览器/插件层面的，样式不可控
 * - 本组件实现的是“应用内的连接确认提示”，用于对齐你想要的交互与视觉
 */
import { useMemo } from 'react';
import { BottomSheet } from '../common/BottomSheet';
import { Button } from '../common/Button';
import { useNetwork } from '../../hooks/useNetwork';

interface ConnectWalletSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /**
   * 用于按钮 loading/禁用（通常直接传 useWeb3().isConnecting）
   */
  isLoading?: boolean;
}

export function ConnectWalletSheet({ isOpen, onClose, onConfirm, isLoading }: ConnectWalletSheetProps) {
  const { network } = useNetwork();

  const siteHost = useMemo(() => {
    if (typeof window === 'undefined') return '';
    // 只显示 host（更像“app.uniswap.org”这种感觉）
    return window.location.host;
  }, []);

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={() => {
        // 连接中不允许关闭，避免用户误触导致“不知道发生了什么”
        if (isLoading) return;
        onClose();
      }}
      closeOnOverlayClick={!isLoading}
      maxWidth="max-w-md"
    >
      {/* 站点信息（对齐截图：图标 + 域名 + 网络） */}
      <div className="flex flex-col items-center text-center pt-1">
        <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center shadow">
          <span className="text-3xl">🐝</span>
        </div>
        <div className="mt-3 text-white font-bold text-base">{siteHost || '当前站点'}</div>
        <div className="mt-1 text-text-tertiary text-xs font-bold">{network?.name || '网络'}</div>
      </div>

      {/* 标题与说明 */}
      <div className="mt-4">
        <div className="text-white font-bold text-lg">连接此站点？</div>
        <div className="mt-2 text-text-secondary text-sm leading-relaxed">
          点击“连接”即表示你允许此去中心化应用查看你的公开地址（公钥）。
          这是保护你的数据、防范网络钓鱼风险的重要安全步骤。
        </div>
      </div>

      {/* “账户卡片”区域（尽量模拟截图结构，但不伪造真实余额） */}
      <div className="mt-4 bg-bg-tertiary bg-opacity-40 border border-border-primary rounded-2xl p-3">
        <div className="text-white font-bold">Account</div>
        <div className="mt-1 text-text-tertiary text-xs font-bold">
          账户与余额将由 MetaMask 授权后提供
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          onClick={onClose}
          disabled={!!isLoading}
          className="h-11 font-bold"
        >
          取消
        </Button>
        <Button
          variant="blue"
          onClick={onConfirm}
          loading={!!isLoading}
          className="h-11 font-bold"
        >
          连接
        </Button>
      </div>
    </BottomSheet>
  );
}


