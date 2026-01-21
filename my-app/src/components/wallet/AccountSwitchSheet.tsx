/**
 * AccountSwitchSheet 账户切换弹窗（底部）
 * 交互目标：
 * - 点击右上角“账号区域”弹出，展示已授权账户列表
 * - 点击某个账户：切换为当前使用账户（更新余额/签名者）
 *
 * 重要说明（安全边界）：
 * - 受 MetaMask 限制，DApp 只能看到“用户授权给站点”的账户列表（eth_accounts）
 * - DApp 不能直接读取用户全部账户、更不能强制切换 MetaMask 当前选中账户
 */
import { useEffect, useMemo, useState } from 'react';
import { BottomSheet } from '../common/BottomSheet';
import { Button } from '../common/Button';
import { formatAddress, formatTokenAmount } from '../../utils/formatters';
import { getAccounts, getBalance, requestAccounts } from '../../services/web3Service';
import { useNetwork } from '../../hooks/useNetwork';

interface AccountSwitchSheetProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * 当前使用账户
   */
  activeAccount: string;
  /**
   * 切换账户（由 Web3Context 提供）
   */
  onSelect: (account: string) => Promise<void> | void;
  /**
   * 用于禁用交互（例如正在连接/正在切换）
   */
  loading?: boolean;
}

export function AccountSwitchSheet({ isOpen, onClose, activeAccount, onSelect, loading }: AccountSwitchSheetProps) {
  const [accounts, setAccounts] = useState<string[]>([]);
  /**
   * 账户余额缓存：key=address(lowercase)，value=balance(bigint)
   * - 只在弹窗打开时拉取一次，避免频繁请求
   * - 余额变化通常不需要秒级刷新（如果要做刷新按钮，后面可再加）
   */
  const [balances, setBalances] = useState<Record<string, bigint>>({});
  const [isFetching, setIsFetching] = useState(false);
  const isBusy = !!loading || isFetching;

  const activeLower = useMemo(() => activeAccount.toLowerCase(), [activeAccount]);
  const { network } = useNetwork();
  const nativeSymbol = network?.chain?.nativeCurrency?.symbol || 'ETH';

  // 打开弹窗时拉取一次已授权账户列表（实时）
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const run = async () => {
      setIsFetching(true);
      try {
        const list = await getAccounts();
        if (cancelled) return;
        setAccounts(list);

        // 并行拉取每个账户的余额（BigInt）
        // 注意：getBalance 底层依赖 MetaMask Provider，因此必须在浏览器环境 + 已安装 MetaMask 下使用
        const pairs = await Promise.all(
          list.map(async (addr) => {
            try {
              const bal = await getBalance(addr);
              return [addr.toLowerCase(), bal] as const;
            } catch {
              // 余额读取失败时给 0，不打断弹窗
              return [addr.toLowerCase(), 0n] as const;
            }
          })
        );
        if (cancelled) return;
        const next: Record<string, bigint> = {};
        for (const [k, v] of pairs) next[k] = v;
        setBalances(next);
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={() => {
        // 忙碌时避免误关，降低“点了没反应”的困惑
        if (isBusy) return;
        onClose();
      }}
      closeOnOverlayClick={!isBusy}
    >
      <div className="flex items-center justify-between">
        <div className="text-white font-bold text-lg">切换账户</div>
        <div className="text-text-tertiary text-xs font-bold">{isFetching ? '读取中...' : ''}</div>
      </div>

      <div className="mt-2 text-text-secondary text-sm leading-relaxed">
        这里只会显示你已授权给当前站点的账户。若想显示更多账户，请点击下方“管理授权账户”。
      </div>

      <div className="mt-4 space-y-2">
        {accounts.length === 0 ? (
          <div className="bg-bg-tertiary bg-opacity-40 border border-border-primary rounded-2xl p-3 text-text-tertiary text-sm">
            暂无可切换账户（可能只授权了 1 个账户）
          </div>
        ) : (
          accounts.map((addr) => {
            const isActive = addr.toLowerCase() === activeLower;
            const bal = balances[addr.toLowerCase()] ?? 0n;
            return (
              <button
                key={addr}
                type="button"
                disabled={isBusy}
                onClick={async () => {
                  if (isBusy) return;
                  await onSelect(addr);
                  onClose();
                }}
                className={[
                  'w-full flex items-center justify-between p-3 rounded-2xl border transition-colors',
                  isActive
                    ? 'bg-bg-tertiary border-accent-gold'
                    : 'bg-bg-tertiary bg-opacity-30 border-border-primary hover:bg-opacity-60'
                ].join(' ')}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={[
                      'w-10 h-10 rounded-full flex items-center justify-center font-bold',
                      isActive ? 'bg-accent-gold text-black' : 'bg-bg-secondary text-white'
                    ].join(' ')}
                    title={addr}
                  >
                    {addr.slice(2, 4).toUpperCase()}
                  </div>
                  <div className="text-left">
                    <div className="text-white font-bold text-sm">{formatAddress(addr, 4, 4)}</div>
                    <div className="text-text-tertiary text-[10px] font-bold">
                      余额：{formatTokenAmount(bal, 18, 4)} {nativeSymbol}
                    </div>
                  </div>
                </div>
                {isActive && <div className="text-accent-gold text-xs font-bold">当前</div>}
              </button>
            );
          })
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button
          variant="secondary"
          onClick={onClose}
          disabled={isBusy}
          className="h-11 font-bold"
        >
          关闭
        </Button>
        <Button
          variant="blue"
          loading={isBusy}
          onClick={async () => {
            /**
             * 说明：
             * - 通过 eth_requestAccounts 让 MetaMask 弹出“选择要授权的账户”
             * - 用户可在弹窗内勾选多个账户授权给站点
             */
            try {
              setIsFetching(true);
              await requestAccounts();
              const list = await getAccounts();
              setAccounts(list);
              // 更新余额缓存
              const pairs = await Promise.all(
                list.map(async (addr) => {
                  try {
                    const bal = await getBalance(addr);
                    return [addr.toLowerCase(), bal] as const;
                  } catch {
                    return [addr.toLowerCase(), 0n] as const;
                  }
                })
              );
              const next: Record<string, bigint> = {};
              for (const [k, v] of pairs) next[k] = v;
              setBalances(next);
            } finally {
              setIsFetching(false);
            }
          }}
          className="h-11 font-bold"
        >
          管理授权账户
        </Button>
      </div>
    </BottomSheet>
  );
}


