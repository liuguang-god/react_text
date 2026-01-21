/**
 * Home 首页组件
 * 显示欢迎信息和快速导航
 */

import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PoolList } from '../components/pool/PoolList';
import { MyPools } from '../components/pool/MyPools';
import { Modal } from '../components/common/Modal';
import { Token } from '../utils/predefinedTokens';
import { getAllTokens } from '../services/tokenService';
import { addImportedToken, getImportedTokens } from '../services/storageService';
import { FiPlus, FiChevronDown, FiSearch, FiEdit2, FiChevronLeft, FiMoreHorizontal, FiCheck } from 'react-icons/fi';
import { NETWORKS, type NetworkId } from '../utils/networks';
import { useNetwork } from '../hooks/useNetwork';
import { useToast } from '../components/common/Toast';
import { getTokenInfo } from '../services/tokenService';
import { isValidAddress } from '../utils/formatters';
import { normalizeAddress } from '../utils/address';

export function Home() {
  const navigate = useNavigate();
  const { networkId, setNetworkId } = useNetwork();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('pools');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTab, setSearchTab] = useState('tokens');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNetworkOpen, setIsNetworkOpen] = useState(false);

  const [myTokens, setMyTokens] = useState<Token[]>(getImportedTokens(networkId));
  const [allTokens, setAllTokens] = useState<Token[]>(getAllTokens());
  const [editingAddress, setEditingAddress] = useState<string | null>(null);

  // 添加代币弹窗
  const [showAddTokenModal, setShowAddTokenModal] = useState(false);
  const [addTokenName, setAddTokenName] = useState('');
  const [addTokenAddress, setAddTokenAddress] = useState('');
  const [isAddingToken, setIsAddingToken] = useState(false);

  useEffect(() => {
    setMyTokens(getImportedTokens(networkId));
    setAllTokens(getAllTokens());
  }, [isSearchOpen, networkId]);

  /**
   * 关键修复：搜索弹窗列表出现 “Encountered two children with the same key”
   * 根因：`allTokens` 里可能存在重复 address（例如预置代币 + 导入代币合并后重复）
   * 处理：先按 `networkId + address(小写)` 去重，再做排序/过滤，保证 React key 唯一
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

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = uniqueAllTokens
      // 尽量模拟 Uniswap 的“热门在前”：预定义 token 先展示
      .slice()
      .sort((a, b) => Number(b.isPredefined) - Number(a.isPredefined) || a.symbol.localeCompare(b.symbol));

    if (!q) return list;
    return list.filter(t =>
      t.symbol.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.address.toLowerCase().includes(q)
    );
  }, [uniqueAllTokens, searchQuery]);

  const handleSelectTokenFromSearch = (token: Token) => {
    // 按 Uniswap 的交互：选中后关闭弹窗，并进入下一步页面
    // 这里我们把 tokenA 通过 URL 参数带到“添加流动性”页面，让用户继续选 tokenB
    setIsSearchOpen(false);
    setSearchQuery('');
    navigate(`/add-liquidity?tokenA=${encodeURIComponent(token.address)}`);
  };

  const selectedNetwork = useMemo(() => NETWORKS[networkId], [networkId]);

  const handleSelectNetwork = (id: NetworkId) => {
    setNetworkId(id);
    setIsNetworkOpen(false);
  };

  // 轮播图列表
  const slides = [
    "https://images.unsplash.com/photo-1546182990-dffeafbe841d?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&q=80&w=800",
    // 多加几张轮播图（可根据业务替换为你自己的宣传图/CDN 链接）
    "https://images.unsplash.com/photo-1526378722484-bd91ca387e72?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1518779578993-ec3579fee39f?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38?auto=format&fit=crop&q=80&w=800"
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const tabs = [
    { id: 'tokens', label: '代币' },
    { id: 'my-tokens', label: '我的代币' },
    { id: 'pools', label: '资金池' },
    { id: 'my-pools', label: '我的资金池' },
  ];

  const toggleEdit = (address: string) => {
    setEditingAddress(editingAddress === address ? null : address);
  };

  return (
    <div className="space-y-4 fade-in">
      {/* 搜索栏 - 点击开启搜索界面 */}
      <div className="relative cursor-pointer" onClick={() => setIsSearchOpen(true)}>
        <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-text-tertiary" size={18} />
        <div className="w-full pl-11 pr-10 py-2.5 bg-bg-tertiary rounded-xl text-text-tertiary text-sm font-bold">
          搜索代币和资金池
        </div>
      </div>

      {/* 搜索全屏界面 (基于原型图 1, 2) */}
      <Modal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)}>
        <div className="flex flex-col h-[85vh] -mt-4">
          {/* 头部取消 */}
          <div className="flex items-center py-4">
            <button onClick={() => setIsSearchOpen(false)} className="flex items-center text-white font-bold text-lg">
              <FiChevronLeft size={24} />
              <span>取消</span>
            </button>
          </div>

          {/* 搜索输入框区 */}
          <div className="relative mb-4">
            <div className="flex items-center bg-bg-tertiary rounded-xl p-3 border border-border-primary">
              <input
                type="text"
                placeholder="搜索代币和资金池"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent text-white placeholder-text-tertiary outline-none text-sm font-bold"
              />

              {/* 网络选择（对齐 Uniswap：右侧下拉选择网络） */}
              <div className="relative ml-2">
                <button
                  type="button"
                  onClick={() => setIsNetworkOpen(v => !v)}
                  className="flex items-center space-x-1 px-2 py-1 bg-bg-secondary rounded-lg border border-border-primary hover:bg-opacity-80 transition-all"
                >
                  <div className="w-5 h-5 bg-accent-gold rounded-full flex items-center justify-center">
                    <div className="w-3 h-3 border-2 border-black rounded-sm transform rotate-45"></div>
                  </div>
                  <span className="text-white text-xs font-bold hidden sm:inline">{selectedNetwork.name}</span>
                  <FiChevronDown size={16} className="text-text-secondary" />
                </button>

                {isNetworkOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-bg-secondary border border-border-primary rounded-xl shadow-lg z-50 overflow-hidden">
                    {(Object.keys(NETWORKS) as NetworkId[]).map(id => {
                      const n = NETWORKS[id];
                      const active = n.id === networkId;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleSelectNetwork(n.id)}
                          className="w-full flex items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-bg-tertiary"
                        >
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 rounded-full bg-bg-tertiary flex items-center justify-center text-white text-[10px] font-bold">
                              {n.name.charAt(0)}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-white font-bold">{n.name}</span>
                              <span className="text-text-tertiary text-[10px] font-bold">ChainId: {n.chain.chainId}</span>
                            </div>
                          </div>
                          {active && <FiCheck className="text-accent-gold" size={16} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 搜索 Tabs (带蓝色角标) */}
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

          {/* 搜索结果列表 */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {(searchTab === 'all' || searchTab === 'tokens') && filteredTokens.length > 0 ? (
              filteredTokens.map(token => (
                <button
                  key={`${networkId}:${normalizeAddress(token.address).toLowerCase()}`}
                  onClick={() => handleSelectTokenFromSearch(token)}
                  className="w-full flex items-center justify-between p-3 bg-bg-tertiary bg-opacity-40 rounded-2xl border border-border-primary hover:bg-opacity-70 transition-all"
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
                </button>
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

      {/* 广告轮播区 */}
      <div className="relative rounded-2xl overflow-hidden aspect-[16/9] bg-bg-secondary group">
        {slides.map((slide, index) => (
          <img 
            key={index}
            src={slide} 
            alt={`Ad Slide ${index + 1}`} 
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
              index === currentSlide ? 'opacity-80 group-hover:opacity-100' : 'opacity-0'
            }`}
          />
        ))}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 z-10">
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`切换到第 ${index + 1} 张`}
              onClick={() => setCurrentSlide(index)}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                index === currentSlide ? 'bg-white scale-125' : 'bg-white opacity-30 hover:opacity-60'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 选项卡 */}
      <div className="border-b border-border-primary border-opacity-50">
        <div className="flex justify-between items-center overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-3 font-bold text-xs whitespace-nowrap transition-colors relative ${
                activeTab === tab.id ? 'text-accent-gold' : 'text-text-secondary'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-6 h-0.5 bg-accent-gold rounded-full"></div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 操作按钮栏 - 根据 Tab 切换文案 */}
      <div className="flex items-center space-x-2 py-2">
        <button 
          onClick={() => {
            // “我的代币”：弹出添加代币弹窗；其它 Tab：进入添加流动性
            if (activeTab === 'my-tokens') {
              setShowAddTokenModal(true);
              return;
            }
            navigate('/add-liquidity');
          }}
          className="flex-1 flex items-center justify-center space-x-1 py-2.5 bg-white text-black font-bold rounded-xl hover:bg-opacity-90 transition-all text-sm"
        >
          <FiPlus size={16} />
          <span>{activeTab === 'my-tokens' ? '创建代币' : '添加流动性'}</span>
        </button>

        <button className="flex items-center space-x-1 px-3 py-2.5 bg-bg-tertiary text-white rounded-xl border border-border-primary relative">
          <div className="w-5 h-5 bg-accent-gold rounded-full flex items-center justify-center">
            <div className="w-3 h-3 border-2 border-black rounded-sm transform rotate-45"></div>
          </div>
          <FiChevronDown size={16} className="text-text-secondary" />
        </button>

        <button className="flex items-center space-x-1 px-3 py-2.5 bg-bg-tertiary text-white rounded-xl border border-border-primary relative">
          <span className="font-bold text-sm px-0.5">{activeTab === 'tokens' ? '1天交易量' : 'V2'}</span>
          <FiChevronDown size={16} className="text-text-secondary" />
        </button>
      </div>

      {/* 列表内容 */}
      <div className="pb-20">
        {activeTab === 'pools' && <PoolList />}

        {/* 
          我的资金池：
          你“添加流动性”后生成的 LP 头寸，会在这里展示（从链上读取 LP balance）
          之前这里没渲染内容，所以你点了“我的资金池”会是空白（已修复）
        */}
        {activeTab === 'my-pools' && <MyPools />}
        
        {activeTab === 'tokens' && (
          <div className="space-y-4">
            {uniqueAllTokens.length > 0 ? (
              uniqueAllTokens.map(token => (
                /**
                 * 关键修复：
                 * - allTokens 可能出现重复 address（预置代币 + 导入代币合并/跨网络）
                 * - 这里改为渲染 uniqueAllTokens，并用 networkId + 标准化地址 作为 key，确保 React key 唯一
                 */
                <div
                  key={`${networkId}:${normalizeAddress(token.address).toLowerCase()}`}
                  className="bg-bg-secondary rounded-3xl p-4 border border-border-primary"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-12 h-12 rounded-full bg-accent-gold flex items-center justify-center text-black font-bold shadow-lg mr-3">
                        {token.symbol.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-white font-bold text-lg">{token.symbol}</span>
                          <span className="text-text-tertiary text-xs font-bold">{token.name}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-text-tertiary text-[10px] font-bold">详情</div>
                      <div className="text-accent-gold font-bold text-sm truncate max-w-[100px]">{token.address.slice(0, 6)}...{token.address.slice(-4)}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-y-3 mb-4 text-[10px] font-bold">
                    <div><span className="text-text-tertiary">类型:</span> <span className="text-white ml-1">{token.isPredefined ? '原生' : '导入'}</span></div>
                    <div><span className="text-text-tertiary">精度:</span> <span className="text-white ml-1">{token.decimals}</span></div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-20 bg-bg-secondary rounded-3xl border border-border-primary border-dashed">
                <p className="text-text-tertiary text-sm">暂无代币数据</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'my-tokens' && (
          <div className="space-y-4">
            {myTokens.length > 0 ? (
              myTokens.map(token => {
                const isEditing = editingAddress === token.address;
                return (
                  <div key={token.address} className="bg-bg-secondary rounded-3xl p-4 border border-border-primary">
                    <div className="flex items-center justify-between gap-3">
                      {/* 左侧：头像 + 文本区（可收缩，避免挤压按钮） */}
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="relative shrink-0">
                          <div className="w-14 h-14 rounded-full flex items-center justify-center text-black font-extrabold shadow-lg bg-accent-gold text-xl">
                            {token.symbol.charAt(0)}
                          </div>
                          {/* 原型图：编辑时左下角出现铅笔提示 */}
                          {isEditing && (
                            <div className="absolute -bottom-1 -left-1 w-6 h-6 rounded-full bg-white flex items-center justify-center shadow border border-border-primary">
                              <FiEdit2 className="text-black" size={14} />
                            </div>
                          )}
                        </div>

                        {/* 中间：展示态 vs 编辑态 */}
                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-text-tertiary text-xs font-bold shrink-0">代币名称:</span>
                                <input
                                  className="bg-bg-tertiary border border-border-primary text-white text-xs px-2 py-1 rounded w-full min-w-0 outline-none focus:border-accent-blue"
                                  defaultValue={token.symbol}
                                />
                              </div>
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-text-tertiary text-xs font-bold shrink-0">合约地址:</span>
                                <input
                                  className="bg-bg-tertiary border border-border-primary text-white text-xs px-2 py-1 rounded w-full min-w-0 outline-none focus:border-accent-blue"
                                  defaultValue={token.address}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="min-w-0">
                              <div className="text-white font-extrabold text-2xl leading-none truncate">
                                {token.symbol}
                              </div>
                              <div className="flex items-center gap-2 mt-1 min-w-0">
                                <span className="text-text-tertiary text-xs font-bold shrink-0">合约地址:</span>
                                <span className="text-text-secondary text-xs font-bold truncate min-w-0" title={token.address}>
                                  {token.address}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 右侧：按钮（固定不换行） */}
                      <button
                        onClick={() => toggleEdit(token.address)}
                        className={`shrink-0 whitespace-nowrap px-6 py-2 rounded-full font-bold text-sm transition-all ${
                          isEditing
                            ? 'bg-white text-black'
                            : 'bg-transparent text-accent-gold border border-accent-gold border-opacity-70 hover:bg-accent-gold hover:bg-opacity-10'
                        }`}
                      >
                        {isEditing ? (
                          <span className="inline-flex items-center gap-1">
                            <FiCheck size={16} />
                            保存
                          </span>
                        ) : (
                          '编辑'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-20 bg-bg-secondary rounded-3xl border border-border-primary border-dashed">
                <p className="text-text-tertiary text-sm">暂无自建代币</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 添加代币弹窗（Home: 我的代币） */}
      <Modal
        isOpen={showAddTokenModal}
        onClose={() => {
          if (isAddingToken) return;
          setShowAddTokenModal(false);
        }}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-white font-bold text-xl">添加代币</h3>
            <button
              onClick={() => {
                if (isAddingToken) return;
                setShowAddTokenModal(false);
              }}
              className="text-text-secondary"
            >
              <FiPlus size={24} className="transform rotate-45" />
            </button>
          </div>

          <div className="space-y-4">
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
                <select
                  value={networkId}
                  disabled
                  className="w-full bg-bg-tertiary border border-border-primary rounded-xl p-3 text-white outline-none appearance-none opacity-90"
                >
                  <option value={networkId}>
                    {NETWORKS[networkId].chain.chainName} (ChainId: {NETWORKS[networkId].chain.chainId})
                  </option>
                </select>
                <FiChevronDown className="absolute right-4 top-1/2 transform -translate-y-1/2 text-text-tertiary" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => {
                if (isAddingToken) return;
                setShowAddTokenModal(false);
              }}
              className="py-3 text-text-tertiary font-bold"
              disabled={isAddingToken}
            >
              取消
            </button>
            <button
              className="bg-accent-gold text-black font-bold py-3 rounded-xl disabled:opacity-60"
              disabled={isAddingToken}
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

                  setIsAddingToken(true);
                  // 链上读取 token 信息
                  const chainToken = await getTokenInfo(addr);
                  if (!chainToken) {
                    showToast({ type: 'error', message: '读取代币信息失败，请确认该地址为 ERC20 合约' });
                    return;
                  }

                  const finalToken: Token = {
                    ...chainToken,
                    name: addTokenName.trim() || chainToken.name,
                    isPredefined: false
                  };

                  // 按当前网络隔离保存
                  addImportedToken(finalToken, networkId);
                  showToast({ type: 'success', message: `已添加代币：${finalToken.symbol}` });

                  // 立即刷新“我的代币”列表
                  setMyTokens(getImportedTokens(networkId));
                  setAllTokens(getAllTokens());

                  // 清理 + 关闭
                  setAddTokenName('');
                  setAddTokenAddress('');
                  setShowAddTokenModal(false);
                } catch (e: any) {
                  showToast({ type: 'error', message: e?.message || '添加代币失败' });
                } finally {
                  setIsAddingToken(false);
                }
              }}
            >
              {isAddingToken ? '添加中...' : '确认添加'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
