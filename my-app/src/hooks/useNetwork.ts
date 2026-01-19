/**
 * useNetwork：React Hook，用于获取/切换当前选中网络
 * - 通过 useSyncExternalStore 订阅 networkService 的变化，切换后组件自动刷新
 */

import { useSyncExternalStore } from 'react';
import { getActiveNetwork, getActiveNetworkId, setActiveNetworkId, subscribeActiveNetwork } from '../services/networkService';
import type { NetworkId } from '../utils/networks';

export function useNetwork() {
  const networkId = useSyncExternalStore(
    subscribeActiveNetwork,
    () => getActiveNetworkId(),
    () => getActiveNetworkId()
  );

  const network = getActiveNetwork();

  return {
    networkId,
    network,
    setNetworkId: (id: NetworkId) => setActiveNetworkId(id)
  };
}


