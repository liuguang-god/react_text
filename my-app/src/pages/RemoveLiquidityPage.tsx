/**
 * RemoveLiquidityPage
 * V2 LP 移除流动性（参考 Uniswap Positions 的管理入口）
 */

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useWeb3 } from '../hooks/useWeb3';
import { useApproval } from '../hooks/useApproval';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Loading } from '../components/common/Loading';
import { useToast } from '../components/common/Toast';
import { getPairInfo } from '../services/pairService';
import { getContractWithSigner, sendContractTransaction } from '../services/contractService';
import { getContracts, getContractAddresses } from '../utils/contracts';
import { calculateMinAmount } from '../utils/calculations';
import { addTrackedPair, getDeadline, getSlippage } from '../services/storageService';
import { useNetwork } from '../hooks/useNetwork';
import { formatTokenAmount } from '../utils/formatters';

export function RemoveLiquidityPage() {
  const { address } = useParams<{ address: string }>();
  const navigate = useNavigate();
  const { account, isConnected, isCorrectNetwork, connect, switchNetwork } = useWeb3();
  const { networkId } = useNetwork();
  const { checkAllowance, approve, approving } = useApproval();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [pair, setPair] = useState<Awaited<ReturnType<typeof getPairInfo>>>(null);
  const [percent, setPercent] = useState(25); // 默认移除25%
  const [needsApproval, setNeedsApproval] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  const userLpBalance = pair?.userBalance || 0n;
  const totalSupply = pair?.totalSupply || 0n;

  const liquidityToRemove = useMemo(() => {
    if (userLpBalance === 0n) return 0n;
    return (userLpBalance * BigInt(percent)) / 100n;
  }, [userLpBalance, percent]);

  const estAmount0 = useMemo(() => {
    if (!pair || totalSupply === 0n || liquidityToRemove === 0n) return 0n;
    return (pair.reserve0 * liquidityToRemove) / totalSupply;
  }, [pair, totalSupply, liquidityToRemove]);

  const estAmount1 = useMemo(() => {
    if (!pair || totalSupply === 0n || liquidityToRemove === 0n) return 0n;
    return (pair.reserve1 * liquidityToRemove) / totalSupply;
  }, [pair, totalSupply, liquidityToRemove]);

  useEffect(() => {
    const run = async () => {
      if (!address) return;
      setLoading(true);
      try {
        const info = await getPairInfo(address, account || undefined);
        setPair(info);
        // 访问/管理过的池子也写入缓存，便于下次 Positions 快速展示
        addTrackedPair(address, networkId);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [address, account, networkId]);

  const refreshApproval = async () => {
    if (!account || !address) return;
    if (liquidityToRemove === 0n) return;
    const ok = await checkAllowance(address, account, liquidityToRemove);
    setNeedsApproval(!ok);
  };

  useEffect(() => {
    if (!account || !address) return;
    refreshApproval();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, address, liquidityToRemove]);

  const handleApprove = async () => {
    if (!account || !address) return;
    if (!isCorrectNetwork) {
      showToast({ type: 'warning', message: '请先切换到 BSC Testnet' });
      await switchNetwork();
      return;
    }
    try {
      await approve(address, account);
      showToast({ type: 'success', message: '已授权 LP 代币' });
      await refreshApproval();
    } catch (e: any) {
      showToast({ type: 'error', message: e.message || '授权失败' });
    }
  };

  const handleRemove = async () => {
    if (!pair || !account) return;
    if (liquidityToRemove === 0n) return;
    if (!isCorrectNetwork) {
      showToast({ type: 'warning', message: '请先切换到 BSC Testnet' });
      await switchNetwork();
      return;
    }

    setIsRemoving(true);
    try {
      const CONTRACTS = getContracts();
      const CONTRACT_ADDRESSES = getContractAddresses();
      const slippage = getSlippage();
      const deadline = Math.floor(Date.now() / 1000) + getDeadline() * 60;
      const amount0Min = calculateMinAmount(estAmount0, slippage);
      const amount1Min = calculateMinAmount(estAmount1, slippage);

      const router = await getContractWithSigner(CONTRACT_ADDRESSES.router, CONTRACTS.router.abi, account);
      if (!router) throw new Error('无法创建Router合约实例');

      const receipt = await sendContractTransaction(router, 'removeLiquidity', [
        pair.token0.address,
        pair.token1.address,
        liquidityToRemove,
        amount0Min,
        amount1Min,
        account,
        deadline
      ]);

      showToast({ type: 'success', message: '移除流动性成功！', txHash: receipt?.hash });
      setTimeout(() => navigate('/positions'), 1200);
    } catch (e: any) {
      showToast({ type: 'error', message: e.message || '移除流动性失败' });
    } finally {
      setIsRemoving(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">移除流动性</h1>
          <Button variant="secondary" onClick={() => navigate(-1)}>返回</Button>
        </div>
        <Card className="text-center py-10">
          <p className="text-text-secondary mb-4">连接钱包后才能移除流动性</p>
          <Button variant="blue" onClick={connect}>连接 MetaMask</Button>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loading size="lg" text="加载中..." />
      </div>
    );
  }

  if (!pair) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 fade-in">
        <Card className="text-center py-10">
          <p className="text-text-secondary mb-4">未找到该流动池</p>
          <Button variant="secondary" onClick={() => navigate('/positions')}>返回 Positions</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">移除流动性</h1>
          <div className="text-text-tertiary text-xs mt-1">
            {pair.token0.symbol}/{pair.token1.symbol}
          </div>
        </div>
        <Button variant="secondary" onClick={() => navigate(-1)}>返回</Button>
      </div>

      <Card>
        <div className="text-text-secondary text-sm mb-2">我的 LP 余额</div>
        <div className="text-white font-bold">
          {formatTokenAmount(userLpBalance, 18, 6)}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="text-text-secondary text-sm">移除比例</div>
          <div className="text-white font-bold">{percent}%</div>
        </div>
        <input
          type="range"
          min={1}
          max={100}
          value={percent}
          onChange={(e) => setPercent(parseInt(e.target.value, 10))}
          className="w-full"
        />

        <div className="grid grid-cols-2 gap-3 mt-4 text-xs">
          <div className="bg-bg-tertiary rounded-xl p-3 border border-border-primary">
            <div className="text-text-secondary mb-1">预计获得 {pair.token0.symbol}</div>
            <div className="text-white font-bold">
              {formatTokenAmount(estAmount0, pair.token0.decimals, 6)}
            </div>
          </div>
          <div className="bg-bg-tertiary rounded-xl p-3 border border-border-primary">
            <div className="text-text-secondary mb-1">预计获得 {pair.token1.symbol}</div>
            <div className="text-white font-bold">
              {formatTokenAmount(estAmount1, pair.token1.decimals, 6)}
            </div>
          </div>
        </div>
      </Card>

      {!isCorrectNetwork ? (
        <Button variant="primary" fullWidth onClick={switchNetwork}>
          切换到 BSC Testnet
        </Button>
      ) : needsApproval ? (
        <Button variant="primary" fullWidth onClick={handleApprove} loading={approving}>
          授权 LP 代币
        </Button>
      ) : (
        <Button variant="primary" fullWidth onClick={handleRemove} loading={isRemoving}>
          确认移除
        </Button>
      )}
    </div>
  );
}


