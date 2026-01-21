/**
 * NotificationSheet：通知底部弹窗（应用内）
 * - 视觉/交互参考 MetaMask/Uniswap 的“通知中心”
 * - 展示本应用产生的交易/提示信息
 */
import { useMemo, useState } from 'react';
import { FiBell, FiExternalLink, FiTrash2 } from 'react-icons/fi';
import { BottomSheet } from '../common/BottomSheet';
import { Button } from '../common/Button';
import { formatTimeAgo } from '../../utils/formatters';
import { getActiveNetwork } from '../../services/networkService';
import {
  clearAllNotifications,
  markAllRead,
  type AppNotification,
  type AppNotificationCategory
} from '../../services/notificationService';

interface NotificationSheetProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
}

type TabKey = 'all' | AppNotificationCategory;

export function NotificationSheet({ isOpen, onClose, notifications }: NotificationSheetProps) {
  const [tab, setTab] = useState<TabKey>('all');

  const filtered = useMemo(() => {
    if (tab === 'all') return notifications;
    return notifications.filter(n => n.category === tab);
  }, [notifications, tab]);

  const explorerBase = useMemo(() => {
    // 目前项目主要跑 BSC Testnet，这里先使用“当前选中网络”的浏览器地址
    // 若需要按每条通知的 networkId 精确跳转，后续可扩展为：NETWORKS[n.networkId].chain.blockExplorerUrls[0]
    const net = getActiveNetwork();
    return net.chain.blockExplorerUrls?.[0] || 'https://testnet.bscscan.com';
  }, []);

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={() => {
        onClose();
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FiBell className="text-white" />
          <div className="text-white font-bold text-lg">通知</div>
        </div>
        <button
          type="button"
          onClick={() => {
            clearAllNotifications();
            onClose();
          }}
          className="text-text-tertiary hover:text-white transition-colors"
          title="清空通知"
        >
          <FiTrash2 size={18} />
        </button>
      </div>

      {/* Tabs：所有 / 钱包 / Web3 */}
      <div className="mt-3 flex items-center gap-5 text-sm font-bold">
        {[
          { key: 'all' as const, label: '所有' },
          { key: 'wallet' as const, label: '钱包' },
          { key: 'web3' as const, label: 'Web3' }
        ].map(t => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={active ? 'text-white' : 'text-text-secondary hover:text-white transition-colors'}
            >
              {t.label}
              {active && <div className="h-0.5 bg-white rounded-full mt-1" />}
            </button>
          );
        })}
      </div>

      {/* MetaMask 限制说明：避免用户误以为能读取扩展通知 */}
      <div className="mt-3 text-text-tertiary text-xs leading-relaxed">
        说明：浏览器应用无法直接读取 MetaMask 扩展的“通知列表”。这里展示的是 BeehiveSwap
        应用内通知（交易成功/失败等）。
      </div>

      <div className="mt-3 space-y-2 max-h-[55vh] overflow-auto pr-1">
        {filtered.length === 0 ? (
          <div className="bg-bg-tertiary bg-opacity-30 border border-border-primary rounded-2xl p-4 text-text-tertiary text-sm">
            暂无通知
          </div>
        ) : (
          filtered.map(n => <NotificationRow key={n.id} n={n} explorerBase={explorerBase} />)
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onClose} className="h-11 font-bold">
          关闭
        </Button>
        <Button
          variant="blue"
          onClick={() => {
            markAllRead();
            onClose();
          }}
          className="h-11 font-bold"
        >
          标记已读
        </Button>
      </div>
    </BottomSheet>
  );
}

function NotificationRow({ n, explorerBase }: { n: AppNotification; explorerBase: string }) {
  const dotColor =
    n.type === 'success'
      ? 'bg-accent-green'
      : n.type === 'error'
      ? 'bg-accent-red'
      : n.type === 'warning'
      ? 'bg-accent-gold'
      : 'bg-accent-blue';

  return (
    <div
      className={[
        'flex items-start justify-between gap-3 p-3 rounded-2xl border',
        n.read ? 'bg-bg-tertiary bg-opacity-20 border-border-primary' : 'bg-bg-tertiary bg-opacity-40 border-border-primary'
      ].join(' ')}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className={`mt-1 w-2.5 h-2.5 rounded-full ${dotColor}`} />
        <div className="min-w-0">
          <div className="text-white text-sm font-bold break-words">{n.message}</div>
          <div className="mt-1 text-text-tertiary text-[10px] font-bold">
            {formatTimeAgo(n.createdAt)} · {n.category === 'wallet' ? '钱包' : 'Web3'}
          </div>
        </div>
      </div>

      {n.txHash ? (
        <a
          href={`${explorerBase}/tx/${n.txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-text-secondary hover:text-white transition-colors"
          title="在区块浏览器查看交易"
        >
          <FiExternalLink size={18} />
        </a>
      ) : null}
    </div>
  );
}


