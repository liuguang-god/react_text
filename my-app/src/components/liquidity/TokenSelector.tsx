/**
 * TokenSelector 代币选择器组件
 * 用于选择代币
 */

import React, { useState, useMemo } from 'react';
import { Modal } from '../common/Modal';
import type { Token } from '../../utils/predefinedTokens';
import { getImportedTokens } from '../../services/storageService';
import { getTokenInfo } from '../../services/tokenService';
import { useDebounce } from '../../hooks/useDebounce';
import { isValidAddress, formatAddress } from '../../utils/formatters';
import { FiSearch, FiChevronDown, FiChevronLeft, FiMoreHorizontal, FiCheck } from 'react-icons/fi';
import { NETWORKS, type NetworkId } from '../../utils/networks';
import { useNetwork } from '../../hooks/useNetwork';

interface TokenSelectorProps {
  selectedToken: Token | null;
  otherToken: Token | null;
  onSelect: (token: Token) => void;
  label?: string;
}

export function TokenSelector({ selectedToken, otherToken, onSelect }: TokenSelectorProps) {
  const { networkId, setNetworkId } = useNetwork();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('tokens');
  const [customToken, setCustomToken] = useState<Token | null>(null);
  const [isNetworkOpen, setIsNetworkOpen] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 300);

  const allTokens = useMemo(() => {
    const imported = getImportedTokens(networkId);
    const predefined = NETWORKS[networkId].predefinedTokens;
    /**
     * 关键修复：
     * 预置代币 + 导入代币简单拼接时，可能出现“同地址重复”（例如用户导入了一个已预置的代币）。
     * React 列表渲染 key 使用 token.address，会触发：
     * "Encountered two children with the same key"
     * 这里按 address 去重，优先保留预置代币（信息更稳定/更可信）。
     */
    const map = new Map<string, Token>();
    for (const t of predefined) {
      map.set(t.address.toLowerCase(), t);
    }
    for (const t of imported) {
      const key = t.address.toLowerCase();
      if (!map.has(key)) map.set(key, t);
    }
    return Array.from(map.values());
  }, [networkId]);

  const filteredTokens = useMemo(() => {
    let tokens = allTokens;
    if (otherToken) {
      tokens = tokens.filter(t => t.address.toLowerCase() !== otherToken.address.toLowerCase());
    }
    if (debouncedSearch) {
      const query = debouncedSearch.toLowerCase();
      tokens = tokens.filter(
        t =>
          t.symbol.toLowerCase().includes(query) ||
          t.name.toLowerCase().includes(query) ||
          t.address.toLowerCase().includes(query)
      );
    }
    return tokens;
  }, [allTokens, otherToken, debouncedSearch]);

  const selectedNetwork = useMemo(() => NETWORKS[networkId], [networkId]);

  const handleSelect = (token: Token) => {
    onSelect(token);
    setIsOpen(false);
  };

  const handleSelectNetwork = (id: NetworkId) => {
    setNetworkId(id);
    setIsNetworkOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center justify-between px-3 py-2 bg-bg-tertiary hover:bg-opacity-80 rounded-xl transition-colors min-w-[140px] border border-border-primary"
      >
        <div className="flex items-center">
          {selectedToken ? (
            <>
              <div className="w-6 h-6 rounded-full bg-accent-gold flex items-center justify-center text-black text-[10px] font-bold mr-2">
                {selectedToken.symbol.charAt(0)}
              </div>
              <span className="font-bold text-sm text-white">{selectedToken.symbol}</span>
            </>
          ) : (
            <span className="text-white font-bold text-sm">选择代币</span>
          )}
        </div>
        <FiChevronDown size={18} className="ml-2 text-white" />
      </button>

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <div className="flex flex-col h-[80vh]">
          {/* 自定义头部 */}
          <div className="flex items-center space-x-2 py-4">
            <button onClick={() => setIsOpen(false)} className="flex items-center text-white font-bold text-lg">
              <FiChevronLeft size={24} />
              <span>取消</span>
            </button>
          </div>

          {/* 搜索栏 */}
          <div className="relative mb-4">
            <div className="flex items-center bg-bg-tertiary rounded-xl p-3 border border-border-primary focus-within:border-accent-blue transition-all">
              <input
                type="text"
                placeholder="搜索代币和资金池"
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
                    {/* 用菱形做“网络图标”占位（避免引入图片资源） */}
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

          {/* 标签页 */}
          <div className="flex space-x-6 border-b border-border-primary mb-4">
            {['全部', '代币', '资金池'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab === '代币' ? 'tokens' : tab === '资金池' ? 'pools' : 'all')}
                className={`pb-3 text-sm font-bold transition-colors relative ${
                  (tab === '全部' && activeTab === 'all') || (tab === '代币' && activeTab === 'tokens') || (tab === '资金池' && activeTab === 'pools')
                    ? 'text-accent-gold'
                    : 'text-text-secondary'
                }`}
              >
                {tab}
                {((tab === '全部' && activeTab === 'all') || (tab === '代币' && activeTab === 'tokens') || (tab === '资金池' && activeTab === 'pools')) && (
                  <div className="absolute bottom-0 left-0 w-full h-1 bg-accent-gold rounded-full"></div>
                )}
              </button>
            ))}
          </div>

          <div className="text-text-tertiary text-xs mb-4 font-bold">按 24 小时代币交易量排序</div>

          {/* 代币列表 */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {filteredTokens.map(token => (
              <button
                key={token.address}
                onClick={() => handleSelect(token)}
                className="w-full flex items-center justify-between p-3 bg-bg-tertiary bg-opacity-40 hover:bg-opacity-100 rounded-2xl transition-all border border-transparent hover:border-border-primary group"
              >
                <div className="flex items-center">
                  <div className="w-10 h-10 rounded-full bg-accent-green flex items-center justify-center text-black font-bold mr-3 shadow-lg">
                    {token.symbol.charAt(0)}
                  </div>
                  <div className="text-left">
                    <div className="font-bold text-white text-base">{token.symbol}</div>
                    <div className="text-[10px] text-text-tertiary font-medium">
                      {token.name} {formatAddress(token.address)}
                    </div>
                  </div>
                </div>
                <FiMoreHorizontal size={20} className="text-text-tertiary group-hover:text-white transition-colors" />
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}

