/**
 * AddLiquidityPage 添加流动性页面
 * 完整的添加流动性流程
 */

import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Token } from '../utils/predefinedTokens';
import { TokenSelector } from '../components/liquidity/TokenSelector';
import { Card } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { useWeb3 } from '../hooks/useWeb3';
import { useApproval } from '../hooks/useApproval';
import { useToast } from '../components/common/Toast';
import { getTokenBalance, getTokenInfo } from '../services/tokenService';
import { getPairAddress, getPairInfo } from '../services/pairService';
import { getContractWithSigner, sendContractTransaction } from '../services/contractService';
import { getContracts, getContractAddresses } from '../utils/contracts';
import { parseTokenAmount, formatAddress, isValidAddress } from '../utils/formatters';
import { calculateMinAmount } from '../utils/calculations';
import { isValidTokenAmount, sanitizeTokenAmount } from '../utils/validators';
import { addImportedToken, addTrackedPair, getDeadline, getSlippage, getImportedTokens } from '../services/storageService';
import { FiSettings, FiPlus, FiChevronDown, FiGrid, FiChevronLeft, FiCheck, FiSearch, FiMoreHorizontal } from 'react-icons/fi';
import { getAllTokens } from '../services/tokenService';
import { getPriceRatio } from '../services/uniswapV2Service';
import { normalizeAddress } from '../utils/address';
import { useNetwork } from '../hooks/useNetwork';
import { NETWORKS } from '../utils/networks';
import { usePool } from '../contexts/PoolContext';

export function AddLiquidityPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { account, isConnected, connect, isCorrectNetwork, switchNetwork } = useWeb3();
  const { networkId } = useNetwork();
  const { refreshMyPools } = usePool();
  const { checkAllowance, approve, approving } = useApproval();
  const { showToast } = useToast();

  const [step, setStep] = useState<1 | 2>(1);
  const [tokenA, setTokenA] = useState<Token | null>(null);
  const [tokenB, setTokenB] = useState<Token | null>(null);
  const [amountA, setAmountA] = useState('');
  const [amountB, setAmountB] = useState('');
  const [, setBalanceA] = useState<bigint>(0n);
  const [, setBalanceB] = useState<bigint>(0n);
  const [priceRatio, setPriceRatio] = useState<number>(0);
  const [poolExists, setPoolExists] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [needsApprovalA, setNeedsApprovalA] = useState(false);
  const [needsApprovalB, setNeedsApprovalB] = useState(false);

  // 搜索和代币弹窗状态
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTab, setSearchTab] = useState('tokens');
  const [showAddTokenModal, setShowAddTokenModal] = useState(false);
  const [isEditing, setIsEditing] = useState<string | null>(null);

  // 添加代币表单（最小可用：头像可选；网络固定为 BSC Testnet）
  const [addTokenName, setAddTokenName] = useState('');
  const [addTokenAddress, setAddTokenAddress] = useState('');
  // 重要：本项目当前主要跑在 BSC Testnet；导入代币也按网络隔离存储
  const ADD_TOKEN_NETWORK_ID = 'bsc_testnet';

  // 获取真实已创建/导入的代币列表
  const [createdTokens, setCreatedTokens] = useState<Token[]>(getImportedTokens());
  const [allTokens, setAllTokens] = useState<Token[]>(getAllTokens());

  /**
   * 关键修复：搜索弹窗列表出现 “Encountered two children with the same key”
   * 根因：`allTokens` 里可能存在重复 address（例如预置代币 + 导入代币合并后重复）
   * 处理：按 `networkId + address(小写)` 去重，保证 React key 唯一
   */
  const uniqueAllTokens = useMemo(() => {
    const seen = new Set<string>();
    return allTokens.filter((t) => {
      const addr = normalizeAddress(t.address).toLowerCase();
      const key = `${networkId}:${addr}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [allTokens, networkId]);

  useEffect(() => {
    setCreatedTokens(getImportedTokens());
    setAllTokens(getAllTokens());
  }, [showAddTokenModal, isSearchOpen, networkId]);

  // 打开弹窗时重置表单，避免上一次输入残留
  useEffect(() => {
    if (!showAddTokenModal) return;
    setAddTokenName('');
    setAddTokenAddress('');
  }, [showAddTokenModal]);

  // 支持从 URL 参数预填 token（用于首页/搜索页“选中代币后进入下一步”）
  // 示例：/add-liquidity?tokenA=0x...&tokenB=0x...
  useEffect(() => {
    let cancelled = false;

    const loadTokenFromParam = async (key: 'tokenA' | 'tokenB'): Promise<Token | null> => {
      const raw = searchParams.get(key);
      if (!raw) return null;
      const addr = normalizeAddress(raw);
      if (!isValidAddress(addr)) return null;

      // 优先从本地已知列表命中（减少 RPC 调用）
      const local = getAllTokens().find(t => t.address.toLowerCase() === addr.toLowerCase());
      if (local) return local;

      // 否则尝试链上读取（已做“非合约/非标准 ERC20”降级保护）
      return await getTokenInfo(addr);
    };

    const run = async () => {
      try {
        const [a, b] = await Promise.all([loadTokenFromParam('tokenA'), loadTokenFromParam('tokenB')]);
        if (cancelled) return;

        if (a) setTokenA(a);
        if (b && (!a || b.address.toLowerCase() !== a.address.toLowerCase())) setTokenB(b);
      } catch (e) {
        // URL 参数不正确时不打断页面流程
        console.warn('解析 URL 代币参数失败:', e);
      }
    };

    // 仅当参数变化时重新解析
    run();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  // 查询余额等逻辑保持不变...
  useEffect(() => {
    if (!account || !tokenA) return;
    getTokenBalance(tokenA.address, account).then(setBalanceA);
  }, [account, tokenA]);

  useEffect(() => {
    if (!account || !tokenB) return;
    getTokenBalance(tokenB.address, account).then(setBalanceB);
  }, [account, tokenB]);

  useEffect(() => {
    if (!tokenA || !tokenB) return;
    const fetchPoolInfo = async () => {
      const pairAddress = await getPairAddress(tokenA.address, tokenB.address);
      if (pairAddress) {
        setPoolExists(true);
        const pairInfo = await getPairInfo(pairAddress);
        if (pairInfo) {
          // 用 Uniswap V2 SDK 计算：1 tokenA = ? tokenB
          // 这样即使 pairInfo.token0/token1 的顺序与用户选择 tokenA/tokenB 不一致，也不会算错
          const ratio = getPriceRatio(pairInfo, tokenA, tokenB);
          setPriceRatio(ratio);
        }
      } else {
        setPoolExists(false);
        setPriceRatio(0);
      }
    };
    fetchPoolInfo();
  }, [tokenA, tokenB]);

  useEffect(() => {
    if (!amountA || !priceRatio || !poolExists) return;
    const numA = parseFloat(amountA);
    if (isNaN(numA)) return;
    const calculatedB = (numA * priceRatio).toFixed(6);
    setAmountB(calculatedB);
  }, [amountA, priceRatio, poolExists]);

  const checkApprovals = async () => {
    if (!account || !tokenA || !tokenB || !amountA || !amountB) return;
    const amountABigInt = parseTokenAmount(amountA, tokenA.decimals);
    const amountBBigInt = parseTokenAmount(amountB, tokenB.decimals);
    const [approvedA, approvedB] = await Promise.all([
      checkAllowance(tokenA.address, account, amountABigInt),
      checkAllowance(tokenB.address, account, amountBBigInt)
    ]);
    setNeedsApprovalA(!approvedA);
    setNeedsApprovalB(!approvedB);
  };

  useEffect(() => {
    // 第2步中，输入变化后自动刷新授权状态（减少“无法测试”的卡点）
    if (step !== 2) return;
    if (!account || !tokenA || !tokenB) return;
    if (!amountA || !amountB) return;
    if (!isValidTokenAmount(amountA) || !isValidTokenAmount(amountB)) return;
    checkApprovals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, account, tokenA?.address, tokenB?.address, amountA, amountB]);

  const handleApproveToken = async (token: Token) => {
    if (!account) return;
    if (!isCorrectNetwork) {
      showToast({ type: 'warning', message: '请先切换到 BSC Testnet' });
      await switchNetwork();
      return;
    }

    try {
      await approve(token.address, account);
      showToast({ type: 'success', message: `已授权 ${token.symbol}` });
      await checkApprovals();
    } catch (error: any) {
      showToast({ type: 'error', message: error.message || '授权失败' });
    }
  };

  const handleAddLiquidity = async () => {
    if (!account || !tokenA || !tokenB || !amountA || !amountB) return;
    setIsAdding(true);
    try {
      const CONTRACTS = getContracts();
      const CONTRACT_ADDRESSES = getContractAddresses();
      const amountABigInt = parseTokenAmount(amountA, tokenA.decimals);
      const amountBBigInt = parseTokenAmount(amountB, tokenB.decimals);
      const slippage = getSlippage();
      const deadline = Math.floor(Date.now() / 1000) + getDeadline() * 60;
      const amountAMin = calculateMinAmount(amountABigInt, slippage);
      const amountBMin = calculateMinAmount(amountBBigInt, slippage);
      const router = await getContractWithSigner(CONTRACT_ADDRESSES.router, CONTRACTS.router.abi, account);
      if (!router) throw new Error('无法创建Router合约实例');
      const receipt = await sendContractTransaction(router, 'addLiquidity', [
        tokenA.address, tokenB.address, amountABigInt, amountBBigInt, amountAMin, amountBMin, account, deadline
      ]);
      showToast({ type: 'success', message: '流动性添加成功！', txHash: receipt?.hash });
      /**
       * 关键：把本次参与的 Pair 地址写入本地缓存
       * - Positions 页会优先扫描这些“已知池子”，秒级展示仓位
       * - 避免全网扫 allPairs 太慢/且当池子很旧时容易漏
       */
      try {
        const pairAddress = await getPairAddress(tokenA.address, tokenB.address);
        if (pairAddress) addTrackedPair(pairAddress, networkId);
      } catch {
        // ignore：缓存写入失败不影响交易成功流程
      }
      // 关键：交易成功后立即刷新“我的仓位/资金池”，避免跳转到 Positions 还是旧数据
      refreshMyPools().catch(() => {
        // ignore：刷新失败用户仍可手动点击“刷新”
      });
      // 添加成功后直接跳转到“仓位页”，用户能马上看到自己的 LP 头寸（更符合预期）
      setTimeout(() => navigate('/positions'), 1200);
    } catch (error: any) {
      showToast({ type: 'error', message: error.message || '添加流动性失败' });
    } finally {
      setIsAdding(false);
    }
  };

  const handleContinue = () => {
    if (!tokenA || !tokenB) {
      showToast({ type: 'warning', message: '请选择两个代币' });
      return;
    }
    setStep(2);
    checkApprovals();
  };

  const canSubmit = isConnected && tokenA && tokenB && amountA && amountB && isValidTokenAmount(amountA) && isValidTokenAmount(amountB) && !needsApprovalA && !needsApprovalB;

  return (
    <div className="max-w-md mx-auto space-y-4 fade-in pb-10">
      {/* 头部 */}
      <div className="flex items-center justify-between py-2">
        <button onClick={() => navigate(-1)} className="flex items-center text-white font-bold text-lg">
          <FiChevronLeft size={24} />
          <span>取消</span>
        </button>
        {!isConnected ? (
          <button onClick={connect} className="bg-accent-blue text-white font-bold px-4 py-1.5 rounded-lg text-sm">
            连接
          </button>
        ) : (
          <div className="flex items-center bg-bg-tertiary px-3 py-1.5 rounded-lg border border-border-primary">
            <div className="w-5 h-5 bg-text-tertiary rounded-full mr-2"></div>
            <span className="text-white text-xs font-bold">{formatAddress(account!)}</span>
          </div>
        )}
      </div>

      {/* 搜索栏 */}
      <div className="relative cursor-pointer" onClick={() => setIsSearchOpen(true)}>
        <div className="flex items-center bg-bg-tertiary rounded-xl p-3 border border-border-primary">
          <FiSearch className="mr-2 text-text-tertiary" size={18} />
          <span className="flex-1 text-text-tertiary text-sm font-bold">搜索代币和资金池</span>
        </div>
      </div>

      {/* 步骤指示器 */}
      <div className="flex items-center justify-center py-4 relative">
        <div className="flex flex-col items-center z-10">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold border-2 ${step === 1 ? 'border-white bg-bg-primary text-white' : 'border-text-tertiary bg-bg-tertiary text-text-tertiary'}`}>
            1
          </div>
          <span className={`text-[10px] mt-1 font-bold ${step === 1 ? 'text-white' : 'text-text-tertiary'}`}>步骤一</span>
          <span className={`text-[10px] font-bold ${step === 1 ? 'text-white' : 'text-text-tertiary'}`}>选择代币对和费用</span>
        </div>
        <div className="w-24 h-0.5 bg-text-tertiary mx-4 -mt-10"></div>
        <div className="flex flex-col items-center z-10">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold border-2 ${step === 2 ? 'border-white bg-bg-primary text-white' : 'border-text-tertiary bg-bg-tertiary text-text-tertiary'}`}>
            2
          </div>
          <span className={`text-[10px] mt-1 font-bold ${step === 2 ? 'text-white' : 'text-text-tertiary'}`}>步骤二</span>
          <span className={`text-[10px] font-bold ${step === 2 ? 'text-white' : 'text-text-tertiary'}`}>输入存款金额</span>
        </div>
      </div>

      {step === 1 ? (
        <>
          {/* 选择配对 */}
          <Card className="bg-transparent border-none p-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-bold text-lg">选择配对</h3>
            <div className="flex items-center space-x-2">
              <button className="flex items-center justify-center px-3 py-3 bg-bg-tertiary rounded-2xl border border-border-primary hover:bg-opacity-80 transition-all space-x-1">
                <FiGrid size={20} className="text-white" />
                <FiChevronDown size={18} className="text-white" />
              </button>
              <button className="flex items-center justify-center px-4 py-3 bg-bg-tertiary rounded-2xl border border-border-primary space-x-1 hover:bg-opacity-80 transition-all">
                <span className="text-white font-bold text-sm">V2</span>
                <FiChevronDown size={18} className="text-white" />
              </button>
              <button className="flex items-center justify-center px-3 py-3 bg-bg-tertiary rounded-2xl border border-border-primary hover:bg-opacity-80 transition-all space-x-1">
                <FiSettings size={20} className="text-white" />
                <FiChevronDown size={18} className="text-white" />
              </button>
            </div>
            </div>

            <div className="text-text-tertiary text-[10px] font-bold mb-4">
              选择你想要提供流动性的代币。你可以在所有支持的网络上选择代币。
            </div>

            <div className="flex items-center justify-between space-x-4 mb-6">
              <div className="flex-1">
                <TokenSelector
                  selectedToken={tokenA}
                  otherToken={tokenB}
                  onSelect={setTokenA}
                />
              </div>
              <div className="flex-1">
                <TokenSelector
                  selectedToken={tokenB}
                  otherToken={tokenA}
                  onSelect={setTokenB}
                />
              </div>
            </div>

            <div className="mb-6">
              <h4 className="text-white font-bold text-base mb-1">费用等级</h4>
              <p className="text-text-tertiary text-[10px] font-bold">费用等级通过提供流动性赚取的金额。所有 V2 资金池均收取 0.3% 的固定费用。</p>
            </div>

            {/* 你创建的代币 */}
            <div className="space-y-4">
              <h4 className="text-white font-bold text-base">你创建的代币</h4>
              <div className="space-y-3">
                {createdTokens.length > 0 ? (
                  createdTokens.map((token) => (
                    <div key={`${networkId}:${normalizeAddress(token.address).toLowerCase()}`} className="bg-bg-tertiary rounded-2xl p-4 border border-border-primary">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-accent-green flex items-center justify-center text-black font-bold shrink-0">
                            {token.symbol.charAt(0)}
                          </div>
                          <div className="text-left flex-1 min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-text-tertiary text-[10px] font-bold shrink-0">代币名称:</span>
                              {isEditing === token.address ? (
                                <input
                                  className="bg-bg-primary text-white text-xs px-2 py-0.5 rounded border border-accent-blue outline-none w-full min-w-0"
                                  defaultValue={token.name}
                                />
                              ) : (
                                <span className="text-white font-bold text-sm truncate min-w-0">{token.name}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-1 min-w-0">
                              <span className="text-text-tertiary text-[10px] font-bold shrink-0">合约地址:</span>
                              {isEditing === token.address ? (
                                <input
                                  className="bg-bg-primary text-white text-xs px-2 py-0.5 rounded border border-accent-blue outline-none w-full min-w-0"
                                  defaultValue={token.address}
                                />
                              ) : (
                                <span className="text-white font-bold text-sm truncate min-w-0" title={token.address}>
                                  {token.address}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => setIsEditing(isEditing === token.address ? null : token.address)}
                          className="bg-white text-black font-bold px-4 sm:px-6 py-1.5 rounded-lg text-sm flex items-center space-x-1 shrink-0 whitespace-nowrap"
                        >
                          {isEditing === token.address ? (
                            <>
                              <FiCheck size={14} />
                              <span>保存</span>
                            </>
                          ) : (
                            <span>编辑</span>
                          )}
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 bg-bg-tertiary bg-opacity-30 rounded-2xl border border-dashed border-border-primary">
                    <p className="text-text-tertiary text-xs">暂无自建代币</p>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handleContinue}
              className="w-full mt-8 bg-accent-gold text-black font-bold py-3 rounded-xl flex items-center justify-center space-x-1"
            >
              <span>继续</span>
            </button>
          </Card>
        </>
      ) : (
        <>
          {/* 步骤2: 输入存款金额 */}
          <div className="flex items-center space-x-2 bg-bg-tertiary p-2 rounded-xl border border-border-primary mb-4">
            <div className="text-left">
              <div className="text-white font-bold text-sm">存入代币</div>
              <div className="text-text-tertiary text-[10px] font-bold">指定你的流动资产贡献的代币金额</div>
            </div>
            <div className="ml-auto flex items-center space-x-2">
              <button className="p-2 bg-bg-secondary rounded-lg border border-border-primary flex items-center space-x-1">
                <span className="text-white font-bold text-xs">V2</span>
                <FiChevronDown size={16} className="text-white" />
              </button>
              <button className="p-2 bg-bg-secondary rounded-lg border border-border-primary flex items-center space-x-1">
                <FiSettings size={16} className="text-white" />
                <FiChevronDown size={16} className="text-white" />
              </button>
            </div>
          </div>

          <div className="bg-bg-secondary rounded-2xl p-4 border border-border-primary mb-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <div className="flex items-center -space-x-2 mr-2">
                  <div className="w-8 h-8 rounded-full bg-accent-gold flex items-center justify-center text-black font-bold border-2 border-bg-secondary text-xs">
                    {tokenA?.symbol.charAt(0)}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-accent-green flex items-center justify-center text-black font-bold border-2 border-bg-secondary text-xs">
                    {tokenB?.symbol.charAt(0)}
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  <span className="text-white font-bold text-sm">{tokenA?.symbol}/{tokenB?.symbol}</span>
                  <span className="bg-accent-blue text-white text-[8px] px-1 rounded-sm">V2</span>
                  <span className="text-text-tertiary text-[10px] font-bold">0.3%</span>
                </div>
              </div>
            </div>
            
            <div className="text-text-tertiary text-[10px] font-bold mb-1">当前价格</div>
            <div className="text-accent-gold font-bold text-lg">
              {priceRatio.toFixed(6)} {tokenA?.symbol}/{tokenB?.symbol}
              <span className="text-text-secondary text-sm ml-2">(US$0.947)</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="bg-bg-tertiary rounded-2xl p-4 border border-border-primary flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-10 h-10 rounded-full bg-accent-gold flex items-center justify-center text-black font-bold mr-3">
                  {tokenA?.symbol.charAt(0)}
                </div>
                <span className="text-white font-bold text-lg">{tokenA?.symbol}</span>
              </div>
              <div className="text-right">
                <input
                  type="text"
                  placeholder="0"
                  value={amountA}
                  onChange={(e) => setAmountA(sanitizeTokenAmount(e.target.value))}
                  className="bg-transparent text-white text-2xl font-bold text-right outline-none w-32 placeholder-text-tertiary"
                />
                <div className="text-text-tertiary text-xs font-bold">US$0</div>
              </div>
            </div>

            <div className="bg-bg-tertiary rounded-2xl p-4 border border-border-primary flex items-center justify-between">
              <div className="flex items-center">
                <div className="w-10 h-10 rounded-full bg-accent-green flex items-center justify-center text-black font-bold mr-3">
                  {tokenB?.symbol.charAt(0)}
                </div>
                <span className="text-white font-bold text-lg">{tokenB?.symbol}</span>
              </div>
              <div className="text-right">
                <input
                  type="text"
                  placeholder="0"
                  value={amountB}
                  onChange={(e) => setAmountB(sanitizeTokenAmount(e.target.value))}
                  className="bg-transparent text-white text-2xl font-bold text-right outline-none w-32 placeholder-text-tertiary"
                  disabled={poolExists && priceRatio > 0}
                />
                <div className="text-text-tertiary text-xs font-bold">US$0</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-8">
            <button
              onClick={() => setStep(1)}
              className="bg-bg-tertiary text-white font-bold py-3 rounded-xl border border-border-primary flex items-center justify-center space-x-1"
            >
              <span>上一步</span>
            </button>
            {(!isCorrectNetwork && isConnected) ? (
              <button
                onClick={switchNetwork}
                className="bg-accent-blue text-white font-bold py-3 rounded-xl flex items-center justify-center disabled:opacity-50"
              >
                切换网络
              </button>
            ) : (needsApprovalA || needsApprovalB) ? (
              <div className="space-y-2">
                {needsApprovalA && tokenA && (
                  <button
                    onClick={() => handleApproveToken(tokenA)}
                    disabled={approving}
                    className="w-full bg-white text-black font-bold py-3 rounded-xl disabled:opacity-50"
                  >
                    {approving ? '授权中...' : `授权 ${tokenA.symbol}`}
                  </button>
                )}
                {needsApprovalB && tokenB && (
                  <button
                    onClick={() => handleApproveToken(tokenB)}
                    disabled={approving}
                    className="w-full bg-white text-black font-bold py-3 rounded-xl disabled:opacity-50"
                  >
                    {approving ? '授权中...' : `授权 ${tokenB.symbol}`}
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={handleAddLiquidity}
                disabled={!canSubmit || isAdding}
                className="bg-accent-gold text-black font-bold py-3 rounded-xl flex items-center justify-center space-x-1 disabled:opacity-50"
              >
                <span>{isAdding ? '正在创建...' : '确认创建'}</span>
              </button>
            )}
          </div>
        </>
      )}

      {/* 搜索全屏界面 */}
      <Modal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)}>
        <div className="flex flex-col h-[85vh] -mt-4">
          <div className="flex items-center py-4">
            <button onClick={() => setIsSearchOpen(false)} className="flex items-center text-white font-bold text-lg">
              <FiChevronLeft size={24} />
              <span>取消</span>
            </button>
          </div>

          <div className="relative mb-4">
            <div className="flex items-center bg-bg-tertiary rounded-xl p-3 border border-border-primary">
              <input
                type="text"
                placeholder="搜索代币和资金池"
                autoFocus
                className="flex-1 bg-transparent text-white placeholder-text-tertiary outline-none text-sm font-bold"
              />
              <div className="flex items-center space-x-1 relative">
                <div className="w-5 h-5 bg-accent-gold rounded-full flex items-center justify-center">
                  <div className="w-3 h-3 border-2 border-black rounded-sm transform rotate-45"></div>
                </div>
                <FiChevronDown size={16} className="text-text-secondary" />
              </div>
            </div>
          </div>

          <div className="flex space-x-6 border-b border-border-primary mb-4">
            {['全部', '代币', '资金池'].map((tab) => {
              const tabId = tab === '全部' ? 'all' : tab === '代币' ? 'tokens' : 'pools';
              const isActive = searchTab === tabId;
              return (
                <button
                  key={tab}
                  onClick={() => setSearchTab(tabId)}
                  className={`pb-3 text-sm font-bold transition-colors relative ${
                    isActive ? 'text-accent-gold' : 'text-text-secondary'
                  }`}
                >
                  {tab}
                  {isActive && <div className="absolute bottom-0 left-0 w-full h-1 bg-accent-gold rounded-full"></div>}
                </button>
              );
            })}
          </div>

          <div className="text-text-tertiary text-[10px] font-bold mb-4 italic">按 24 小时代币交易量排序</div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {(searchTab === 'all' || searchTab === 'tokens') && uniqueAllTokens.length > 0 ? (
              uniqueAllTokens.map(token => (
                <div 
                  key={`${networkId}:${normalizeAddress(token.address).toLowerCase()}`} 
                  className="w-full flex items-center justify-between p-3 bg-bg-tertiary bg-opacity-40 rounded-2xl border border-border-primary cursor-pointer hover:bg-opacity-60 transition-all"
                  onClick={() => {
                    // 默认将搜索到的代币设为 tokenA，如果 tokenA 已有且不是当前代币，则设为 tokenB
                    if (!tokenA) setTokenA(token);
                    else if (normalizeAddress(token.address).toLowerCase() !== normalizeAddress(tokenA.address).toLowerCase()) setTokenB(token);
                    setIsSearchOpen(false);
                  }}
                >
                  <div className="flex items-center">
                    <div className="w-10 h-10 rounded-full bg-accent-green flex items-center justify-center text-black font-bold mr-3">
                      {token.symbol.charAt(0)}
                    </div>
                    <div className="text-left">
                      <div className="font-bold text-white text-base">{token.symbol}</div>
                      <div className="text-[10px] text-text-tertiary font-medium">{token.name} {token.address}</div>
                    </div>
                  </div>
                  <FiMoreHorizontal size={20} className="text-text-tertiary" />
                </div>
              ))
            ) : searchTab === 'tokens' ? (
              <div className="text-center py-10 text-text-tertiary text-sm">未找到相关代币</div>
            ) : null}
            
            {(searchTab === 'all' || searchTab === 'pools') && (
              <div className="text-center py-10 text-text-tertiary text-sm italic">
                {searchTab === 'all' && allTokens.length === 0 ? '暂无搜索结果' : '更多资金池正在上线中...'}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* 添加代币弹窗 */}
      <Modal isOpen={showAddTokenModal} onClose={() => setShowAddTokenModal(false)}>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-white font-bold text-xl">添加代币</h3>
            <button onClick={() => setShowAddTokenModal(false)} className="text-text-secondary"><FiPlus size={24} className="transform rotate-45" /></button>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="text-text-tertiary text-xs font-bold block mb-2">代币头像（可选）</label>
              <div className="w-20 h-20 bg-bg-tertiary rounded-2xl border-2 border-dashed border-border-primary flex items-center justify-center cursor-pointer hover:border-accent-blue transition-colors">
                <FiPlus size={32} className="text-text-tertiary" />
              </div>
              <p className="text-[10px] text-text-tertiary mt-2">可不上传（后续可再补充上传 jpg、png）</p>
            </div>

            <div className="space-y-2">
              <label className="text-text-tertiary text-xs font-bold block">代币名称</label>
              <input
                value={addTokenName}
                onChange={(e) => setAddTokenName(e.target.value)}
                className="w-full bg-bg-tertiary border border-border-primary rounded-xl p-3 text-white outline-none focus:border-accent-blue"
                placeholder="可选：不填将自动读取链上名称"
              />
            </div>

            <div className="space-y-2">
              <label className="text-text-tertiary text-xs font-bold block">合约地址</label>
              <input
                value={addTokenAddress}
                onChange={(e) => setAddTokenAddress(e.target.value)}
                className="w-full bg-bg-tertiary border border-border-primary rounded-xl p-3 text-white outline-none focus:border-accent-blue"
                placeholder="必填：0x..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-text-tertiary text-xs font-bold block">网络</label>
              <div className="relative">
                {/* 当前项目默认使用 BSC Testnet（避免用户选错网络导致地址/数据不匹配） */}
                <select
                  value={ADD_TOKEN_NETWORK_ID}
                  disabled
                  className="w-full bg-bg-tertiary border border-border-primary rounded-xl p-3 text-white outline-none appearance-none opacity-90"
                >
                  <option value={ADD_TOKEN_NETWORK_ID}>
                    {NETWORKS[ADD_TOKEN_NETWORK_ID].chain.chainName} (ChainId: {NETWORKS[ADD_TOKEN_NETWORK_ID].chain.chainId})
                  </option>
                </select>
                <FiChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-text-tertiary" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => setShowAddTokenModal(false)} className="py-3 text-text-tertiary font-bold">取消</button>
            <button
              className="bg-accent-gold text-black font-bold py-3 rounded-xl"
              onClick={async () => {
                try {
                  const addr = addTokenAddress.trim();
                  if (!addr) {
                    showToast({ type: 'warning', message: '请填写合约地址' });
                    return;
                  }
                  if (!isValidAddress(addr)) {
                    showToast({ type: 'warning', message: '合约地址格式不正确' });
                    return;
                  }

                  // 优先从链上读取 symbol/name/decimals，确保数据准确
                  const chainToken = await getTokenInfo(addr);
                  if (!chainToken) {
                    showToast({ type: 'error', message: '读取代币信息失败，请确认该地址为 ERC20 合约' });
                    return;
                  }

                  // 允许用户手动填写名称（可选），不填则用链上读取的 name
                  const finalToken = {
                    ...chainToken,
                    name: addTokenName.trim() || chainToken.name,
                    isPredefined: false
                  };

                  // 导入代币按网络隔离保存（这里固定为 BSC Testnet）
                  addImportedToken(finalToken, ADD_TOKEN_NETWORK_ID);
                  showToast({ type: 'success', message: `已添加代币：${finalToken.symbol}` });
                  setShowAddTokenModal(false);
                } catch (e: any) {
                  showToast({ type: 'error', message: e?.message || '添加代币失败' });
                }
              }}
            >
              确认添加
            </button>
          </div>
        </div>
      </Modal>

      {/* 浮动添加代币按钮 (模拟图中的复选框位置) */}
      {/* 
        重要：弹窗打开时隐藏浮动按钮，避免与“确认添加”等按钮重叠（移动端更明显）
        同理，搜索全屏打开时也隐藏，避免遮挡交互
      */}
      {step === 1 && !showAddTokenModal && !isSearchOpen && (
        <button 
          onClick={() => setShowAddTokenModal(true)}
          className="fixed bottom-24 right-6 w-12 h-12 bg-accent-gold rounded-full flex items-center justify-center shadow-lg z-50 hover:scale-110 transition-transform"
        >
          <FiPlus size={24} className="text-black" />
        </button>
      )}
    </div>
  );
}

