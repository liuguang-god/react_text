/**
 * 多链网络配置（最小可用版）
 *
 * 目标：
 * - 真正支持“切换网络后，RPC/合约地址/预置代币”随之变化
 * - 先支持 3 条最常用且与本项目 V2 AMM 模型兼容的网络：
 *   - Ethereum Mainnet（Uniswap V2）
 *   - BNB Chain Mainnet（PancakeSwap V2）
 *   - BSC Testnet（PancakeSwap V2 Testnet）
 *
 * 说明：
 * - 你当前项目的 Pair/Factory/Router ABI 是 UniswapV2 风格，适用于以上三条网络对应的 V2 DEX
 * - 其它链（Base/Arbitrum 等）大多使用 Uniswap V3，不在本次最小实现范围内
 */

import type { Token } from './tokenTypes';

export type NetworkId = 'ethereum' | 'bsc' | 'bsc_testnet';

export type ChainConfig = {
  chainId: number;
  chainName: string;
  nativeCurrency: { name: string; symbol: string; decimals: number };
  rpcUrls: string[];
  blockExplorerUrls: string[];
};

export type NetworkConfig = {
  id: NetworkId;
  name: string;
  chain: ChainConfig;
  // V2 DEX 合约地址（同一套 ABI 即可工作）
  contracts: {
    router: string;
    factory: string;
    wrappedNative: string; // Ethereum: WETH, BNB Chain: WBNB
  };
  // 代币选择弹窗的预置代币（不同网络地址不同）
  predefinedTokens: Token[];
};

export const NETWORKS: Record<NetworkId, NetworkConfig> = {
  ethereum: {
    id: 'ethereum',
    name: 'Ethereum',
    chain: {
      chainId: 1,
      chainName: 'Ethereum Mainnet',
      nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
      rpcUrls: [
        // 公共 RPC 可能限流，建议你后续换成自己的 RPC（Infura/Alchemy/QuickNode）
        'https://eth.public-rpc.com',
        'https://cloudflare-eth.com'
      ],
      blockExplorerUrls: ['https://etherscan.io/']
    },
    // Uniswap V2 官方部署
    contracts: {
      router: '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D',
      factory: '0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f',
      wrappedNative: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2'
    },
    predefinedTokens: [
      { address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', symbol: 'WETH', name: 'Wrapped Ether', decimals: 18, isPredefined: true },
      { address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', symbol: 'USDC', name: 'USD Coin', decimals: 6, isPredefined: true },
      { address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', symbol: 'USDT', name: 'Tether USD', decimals: 6, isPredefined: true },
      { address: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', symbol: 'WBTC', name: 'Wrapped Bitcoin', decimals: 8, isPredefined: true },
      { address: '0x6B175474E89094C44Da98b954EedeAC495271d0F', symbol: 'DAI', name: 'Dai Stablecoin', decimals: 18, isPredefined: true }
    ]
  },

  bsc: {
    id: 'bsc',
    name: 'BNB Chain',
    chain: {
      chainId: 56,
      chainName: 'BNB Smart Chain',
      nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
      rpcUrls: [
        'https://bsc-dataseed1.binance.org/',
        'https://bsc-dataseed2.binance.org/',
        'https://bsc.publicnode.com'
      ],
      blockExplorerUrls: ['https://bscscan.com/']
    },
    // PancakeSwap V2 主网
    contracts: {
      router: '0x10ED43C718714eb63d5aA57B78B54704E256024E',
      factory: '0xCA143Ce32Fe78f1f7019d7d551a6402fC5350c73',
      wrappedNative: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c'
    },
    predefinedTokens: [
      { address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', symbol: 'WBNB', name: 'Wrapped BNB', decimals: 18, isPredefined: true },
      { address: '0xe9e7CEA3DedcA5984780Bafc599bD69ADd087D56', symbol: 'BUSD', name: 'Binance USD', decimals: 18, isPredefined: true },
      { address: '0x55d398326f99059fF775485246999027B3197955', symbol: 'USDT', name: 'Tether USD', decimals: 18, isPredefined: true },
      { address: '0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82', symbol: 'CAKE', name: 'PancakeSwap Token', decimals: 18, isPredefined: true }
    ]
  },

  bsc_testnet: {
    id: 'bsc_testnet',
    name: 'BNB Chain (Testnet)',
    chain: {
      chainId: 97,
      chainName: 'BSC Testnet',
      nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
      rpcUrls: [
        'https://data-seed-prebsc-1-s1.binance.org:8545/',
        'https://data-seed-prebsc-2-s1.binance.org:8545/',
        'https://data-seed-prebsc-1-s2.binance.org:8545/',
        'https://data-seed-prebsc-2-s2.binance.org:8545/',
        'https://bsc-testnet.publicnode.com'
      ],
      blockExplorerUrls: ['https://testnet.bscscan.com/']
    },
    // PancakeSwap V2 测试网
    contracts: {
      router: '0xD99D1c33F9fC3444f8101754aBC46c52416550D1',
      factory: '0x6725F303b657a9451d8BA641348b6761A6CC7a17',
      wrappedNative: '0xae13d989daC2f0dEBFf460aC112a837C89BAa7cd'
    },
    predefinedTokens: [
      { address: '0xae13d989daC2f0dEBFf460aC112a837C89BAa7cd', symbol: 'WBNB', name: 'Wrapped BNB', decimals: 18, isPredefined: true },
      { address: '0x8301F2213c0eeD49a7E28Ae4c3e91722919B8B47', symbol: 'BUSD', name: 'Binance USD', decimals: 18, isPredefined: true },
      // 常用稳定币（测试网）：按你的项目需求更新为指定合约地址
      { address: '0xb91EaD321701A28D42CC0D220072eeA6d120C95a', symbol: 'USDT', name: 'Tether USD', decimals: 18, isPredefined: true },
      { address: '0x8d008B313C1d6C7fE2982F62d32Da7507cF43551', symbol: 'CAKE', name: 'PancakeSwap Token', decimals: 18, isPredefined: true },
      // 你提供的测试网常用代币：加入“预置列表”，方便选择（不必手动导入）
      { address: '0xFD886807575709490b3aE27d369372C288b99BaC', symbol: 'BKC', name: 'BKC', decimals: 18, isPredefined: true },
      { address: '0x8f97cd236fA90b66DdFC5410Dec8eFF0df527F2b', symbol: 'BKDAC', name: 'BKDAC', decimals: 18, isPredefined: true }
    ]
  }
};

export const DEFAULT_NETWORK_ID: NetworkId = 'bsc_testnet';


