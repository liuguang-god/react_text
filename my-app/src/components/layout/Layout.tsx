/**
 * Layout 主布局组件
 * 包含Header和内容区域
 */

import React, { ReactNode } from 'react';
import { Header } from './Header';
import { NetworkSwitch } from '../wallet/NetworkSwitch';
import { Web3ErrorHandler } from '../wallet/Web3ErrorHandler';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <Header />
      {/* 全局 Web3 错误提示（含未安装 MetaMask 引导） */}
      <Web3ErrorHandler />
      
      <main className="container-custom py-6">
        {/* 网络切换提示 */}
        <NetworkSwitch />
        
        {/* 页面内容 */}
        {children}
      </main>
    </div>
  );
}

