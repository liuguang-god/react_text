/**
 * Web3ErrorHandler
 * 统一消费 Web3Context 的 error，并以 Toast/弹窗的形式展示给用户。
 *
 * 目的：
 * - 修复“未安装 MetaMask 点击连接无任何提示”的问题
 * - 避免同样错误信息导致第二次点击不触发提示（通过 clearError 复位）
 */

import { useEffect, useMemo, useState } from 'react';
import { useWeb3 } from '../../hooks/useWeb3';
import { useToast } from '../common/Toast';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';

const METAMASK_DOWNLOAD_URL = 'https://metamask.io/download/';

export function Web3ErrorHandler() {
  const { error, clearError } = useWeb3();
  const { showToast } = useToast();

  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [lastErrorMessage, setLastErrorMessage] = useState<string>('');

  const isMetaMaskMissingError = useMemo(() => {
    if (!lastErrorMessage) return false;
    // 兼容中文/英文提示
    return /metamask/i.test(lastErrorMessage) && /(安装|install|download)/i.test(lastErrorMessage);
  }, [lastErrorMessage]);

  useEffect(() => {
    if (!error) return;

    // 记录错误，供弹窗展示
    setLastErrorMessage(error);

    // 用 Toast 给用户即时反馈（不会打断操作）
    showToast({
      type: 'warning',
      message: error,
      duration: 5000
    });

    // 若是未安装 MetaMask：给出更明确的引导弹窗
    if (/metamask/i.test(error) && /(安装|install|download)/i.test(error)) {
      setIsInstallModalOpen(true);
    }

    // 清掉错误，保证用户下一次点击仍会提示
    clearError();
  }, [error, showToast, clearError]);

  const handleInstall = () => {
    window.open(METAMASK_DOWNLOAD_URL, '_blank', 'noopener,noreferrer');
  };

  return (
    <Modal
      isOpen={isInstallModalOpen && isMetaMaskMissingError}
      onClose={() => setIsInstallModalOpen(false)}
      title="需要安装 MetaMask 钱包"
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="text-text-secondary text-sm leading-relaxed">
          检测到你的浏览器未安装 MetaMask 插件，因此无法弹出连接授权窗口。
          安装后刷新页面，再点击“连接”即可。
        </div>

        {lastErrorMessage && (
          <div className="bg-bg-tertiary border border-border-primary rounded-xl p-3">
            <div className="text-text-tertiary text-xs font-bold mb-1">错误信息</div>
            <div className="text-white text-sm break-words">{lastErrorMessage}</div>
          </div>
        )}

        <div className="bg-bg-tertiary bg-opacity-40 border border-border-primary rounded-xl p-3 text-sm text-text-secondary space-y-1">
          <div className="font-bold text-white mb-1">安装步骤（建议）</div>
          <div>1）点击下面的“去安装 MetaMask”</div>
          <div>2）选择你的浏览器并完成安装</div>
          <div>3）安装后刷新本页面，再点“连接”</div>
        </div>

        <div className="flex items-center justify-end space-x-2 pt-2">
          <Button variant="secondary" onClick={() => setIsInstallModalOpen(false)}>
            我知道了
          </Button>
          <Button variant="primary" onClick={handleInstall}>
            去安装 MetaMask
          </Button>
        </div>
      </div>
    </Modal>
  );
}


