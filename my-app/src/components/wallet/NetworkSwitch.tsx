/**
 * NetworkSwitch 网络切换提示组件
 * 当用户不在正确的网络时显示提示
 */

import React from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import { useWeb3 } from '../../hooks/useWeb3';
import { Button } from '../common/Button';

export function NetworkSwitch() {
  const { isConnected, isCorrectNetwork, networkName, switchNetwork } = useWeb3();

  // 如果未连接或在正确网络上，不显示任何内容
  if (!isConnected || isCorrectNetwork) {
    return null;
  }

  return (
    <div className="bg-accent-red bg-opacity-20 border border-accent-red rounded-xl p-4 mb-4 fade-in">
      <div className="flex items-start">
        <FiAlertTriangle className="text-accent-red mr-3 mt-1 flex-shrink-0" size={24} />
        
        <div className="flex-1">
          <h3 className="font-bold text-accent-red mb-2">
            网络错误
          </h3>
          <p className="text-text-secondary text-sm mb-3">
            您当前连接到 {networkName}。请切换到 BSC 测试网以继续使用。
          </p>
          
          <Button
            variant="primary"
            size="sm"
            onClick={switchNetwork}
          >
            切换到 BSC 测试网
          </Button>
        </div>
      </div>
    </div>
  );
}

