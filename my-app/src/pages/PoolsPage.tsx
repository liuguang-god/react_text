/**
 * PoolsPage 流动池页面
 * 包含流动池列表和我的资金池标签页
 */

import React, { useState } from 'react';
import { Tabs } from '../components/common/Tabs';
import { PoolList } from '../components/pool/PoolList';
import { MyPools } from '../components/pool/MyPools';
import { FiLayers, FiUser, FiGrid } from 'react-icons/fi';

export function PoolsPage() {
  const [activeTab, setActiveTab] = useState('pools');

  const tabs = [
    { id: 'all', label: '全部', icon: <FiGrid size={18} /> },
    { id: 'pools', label: '资金池', icon: <FiLayers size={18} /> },
    { id: 'my', label: '我的资金池', icon: <FiUser size={18} /> }
  ];

  return (
    <div className="space-y-6 fade-in">
      {/* 标题 */}
      <div>
        <h1 className="text-3xl font-bold mb-2">流动池</h1>
        <p className="text-text-secondary">
          为代币对提供流动性，赚取交易手续费
        </p>
      </div>

      {/* 标签页 */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* 内容区域 */}
      <div className="mt-6">
        {(activeTab === 'pools' || activeTab === 'all') && <PoolList />}
        {activeTab === 'my' && <MyPools />}
      </div>
    </div>
  );
}

