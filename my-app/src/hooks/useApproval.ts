/**
 * useApproval 授权Hook
 * 处理代币授权逻辑
 */

import { useState, useCallback } from 'react';
import { getContractWithSigner, sendContractTransaction } from '../services/contractService';
import { ERC20_ABI, getContractAddresses } from '../utils/contracts';
import { getTokenAllowance } from '../services/tokenService';
import { MAX_UINT256 } from '../utils/constants';

export function useApproval() {
  const [approving, setApproving] = useState(false);

  /**
   * 检查授权额度是否足够
   */
  const checkAllowance = useCallback(async (
    tokenAddress: string,
    ownerAddress: string,
    amount: bigint
  ): Promise<boolean> => {
    try {
      const CONTRACT_ADDRESSES = getContractAddresses();
      const allowance = await getTokenAllowance(
        tokenAddress,
        ownerAddress,
        CONTRACT_ADDRESSES.router
      );
      return allowance >= amount;
    } catch (error) {
      console.error('检查授权额度失败:', error);
      return false;
    }
  }, []);

  /**
   * 授权代币
   */
  const approve = useCallback(async (
    tokenAddress: string,
    ownerAddress: string
  ): Promise<boolean> => {
    setApproving(true);

    try {
      const CONTRACT_ADDRESSES = getContractAddresses();
      const contract = await getContractWithSigner(
        tokenAddress,
        ERC20_ABI,
        ownerAddress
      );

      if (!contract) {
        throw new Error('无法创建合约实例');
      }

      await sendContractTransaction(
        contract,
        'approve',
        [CONTRACT_ADDRESSES.router, MAX_UINT256]
      );

      return true;
    } catch (error: any) {
      console.error('授权失败:', error);
      throw error;
    } finally {
      setApproving(false);
    }
  }, []);

  return {
    checkAllowance,
    approve,
    approving
  };
}

