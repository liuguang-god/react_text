/**
 * Header 顶部导航栏组件
 * 包含Logo、导航菜单和钱包连接按钮
 */

import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { WalletButton } from '../wallet/WalletButton';
import { FiBell, FiMenu } from 'react-icons/fi';
import { useNotifications } from '../../hooks/useNotifications';
import { NotificationSheet } from '../wallet/NotificationSheet';
import { markAllRead } from '../../services/notificationService';

export function Header() {
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const { notifications, unreadCount } = useNotifications();

  // 统一维护导航项：桌面端与移动端共用，避免重复代码
  const navItems = useMemo(
    () => [
      { to: '/pools', label: 'Pools' },
      { to: '/positions', label: 'Positions' },
      { to: '/add-liquidity', label: 'New position' }
    ],
    []
  );

  // 路由变化时自动收起移动端菜单，避免遮挡页面
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  return (
    <header className="bg-bg-primary border-b border-border-primary sticky top-0 z-40">
      <div className="container-custom py-3">
        <div className="flex items-center justify-between">
          {/* Logo 和标题 */}
          <Link to="/" className="flex items-center space-x-1.5 hover:opacity-80 transition-opacity flex-shrink-0">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <span className="text-xl">🐝</span>
            </div>
            <h1 className="text-lg font-bold text-white tracking-tighter">BeehiveSwap</h1>
          </Link>

          {/* 导航（参考 Uniswap 结构：Pools / Positions） */}
          <nav className="hidden md:flex items-center space-x-6 ml-8">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-bold transition-colors ${
                    isActive ? 'text-white' : 'text-text-secondary hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center space-x-1 sm:space-x-2">
            {/* 通知图标 */}
            <button
              type="button"
              onClick={() => {
                setIsNotificationOpen(true);
                // 打开即视为“已查看”，把红点消掉（更贴近常见通知交互）
                markAllRead();
              }}
              className="p-1.5 text-text-secondary hover:text-white transition-colors relative"
              aria-label="打开通知"
            >
              <FiBell size={22} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent-red rounded-full border border-bg-primary"></span>
              )}
            </button>

            {/* 菜单图标 */}
            <button
              type="button"
              onClick={() => setIsMenuOpen(v => !v)}
              className="p-1.5 text-text-secondary hover:text-white transition-colors md:hidden"
              aria-label="打开导航菜单"
              aria-expanded={isMenuOpen}
            >
              <FiMenu size={22} />
            </button>

            {/* 钱包连接按钮 */}
            <div className="ml-1">
              <WalletButton />
            </div>
          </div>
        </div>
      </div>

      {/* 通知弹窗（应用内通知中心） */}
      <NotificationSheet
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        notifications={notifications}
      />

      {/* 移动端导航面板：宽度不够时通过“菜单按钮”切换页面（Pools/Positions/New position） */}
      {isMenuOpen && (
        <div className="md:hidden border-t border-border-primary">
          <div className="container-custom py-2">
            {/* 
              移动端 Tab：不强行平均分宽度（避免文字被挤到换行）
              - 允许横向滚动
              - 每个 Tab 文字强制不换行
            */}
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide bg-bg-secondary border border-border-primary rounded-xl p-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setIsMenuOpen(false)}
                  className={({ isActive }) =>
                    [
                      'shrink-0 text-center py-2 px-3 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap',
                      isActive ? 'bg-bg-tertiary text-white' : 'text-text-secondary hover:text-white'
                    ].join(' ')
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

