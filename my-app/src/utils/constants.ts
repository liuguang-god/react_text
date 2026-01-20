/**
 * 应用常量配置
 * 包含BSC测试网配置、合约地址等
 */

// BSC 测试网配置
export const BSC_TESTNET = {
  chainId: 97,
  chainName: 'BSC Testnet',
  nativeCurrency: {
    name: 'BNB',
    symbol: 'BNB',
    decimals: 18
  },
  // 公共 RPC 容易限流/抖动，这里提供多个备选，读取时会自动轮换重试
  // 注意：只用于“读取链上数据”（eth_call），不影响交易签名（交易仍走 MetaMask）
  rpcUrls: [
    'https://data-seed-prebsc-1-s1.binance.org:8545/',
    'https://data-seed-prebsc-2-s1.binance.org:8545/',
    'https://data-seed-prebsc-1-s2.binance.org:8545/',
    'https://data-seed-prebsc-2-s2.binance.org:8545/',
    'https://bsc-testnet.publicnode.com'
  ],
  blockExplorerUrls: ['https://testnet.bscscan.com/']
};

// PancakeSwap V2 合约地址（BSC测试网）
export const PANCAKESWAP_CONTRACTS = {
  // Router 合约地址
  ROUTER: '0xD99D1c33F9fC3444f8101754aBC46c52416550D1',
  // Factory 合约地址
  FACTORY: '0x6725F303b657a9451d8BA641348b6761A6CC7a17',
  // WBNB 合约地址
  WBNB: '0xae13d989daC2f0dEBFf460aC112a837C89BAa7cd'
};

// 默认滑点设置（0.5%）
export const DEFAULT_SLIPPAGE = 0.5;

// 交易截止时间（分钟）
export const DEFAULT_DEADLINE = 20;

// 最大授权额度（2^256 - 1）
export const MAX_UINT256 = '0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';

// 数据缓存时间（毫秒）
export const CACHE_DURATION = {
  POOLS: 5 * 60 * 1000,  // 流动池数据缓存5分钟
  TOKENS: 24 * 60 * 60 * 1000,  // 代币信息缓存24小时
  PRICES: 60 * 1000  // 价格数据缓存1分钟
};

// 本地存储键名
export const STORAGE_KEYS = {
  IMPORTED_TOKENS: 'imported_tokens',
  SLIPPAGE: 'slippage_tolerance',
  DEADLINE: 'transaction_deadline',
  // 用户参与过的 V2 Pair 地址列表（用于 Positions 快速加载，避免全网扫 allPairs 太慢且易漏）
  TRACKED_PAIRS: 'tracked_pairs'
};

/**
 * 代币选择弹窗的“网络列表”（UI/交互对齐 Uniswap）
 *
 * 重要说明：
 * - 你当前项目的合约与代币地址都在 BSC Testnet（PancakeSwap V2）
 * - 为了避免选到其它链导致地址/数据全部不匹配，这里除 BNB Chain 外都先置灰
 * - 后续要多链，只需要补齐对应链的 RPC/合约地址/预置代币列表即可开放
 */
export const TOKEN_SELECTOR_NETWORKS = [
  { id: 'all', name: '所有网络', supported: true },
  { id: 'bsc_testnet', name: 'BNB Chain', supported: true, chainId: BSC_TESTNET.chainId },
  // 以下先按 Uniswap 的展示列出来，但当前项目不支持
  { id: 'ethereum', name: 'Ethereum', supported: false },
  { id: 'unichain', name: 'Unichain', supported: false },
  { id: 'base', name: 'Base', supported: false },
  { id: 'arbitrum', name: 'Arbitrum', supported: false },
  { id: 'polygon', name: 'Polygon', supported: false },
  { id: 'op', name: 'OP Mainnet', supported: false },
  { id: 'solana', name: 'Solana', supported: false }
] as const;

// 常用代币地址（BSC测试网）
export const COMMON_TOKENS = {
  WBNB: '0xae13d989daC2f0dEBFf460aC112a837C89BAa7cd',
  BUSD: '0x8301F2213c0eeD49a7E28Ae4c3e91722919B8B47',
  // 重要：此处为“测试网 USDT”合约地址（与你提供的地址保持一致）
  USDT: '0xb91EaD321701A28D42CC0D220072eeA6d120C95a',
  // 你提供的测试网常用代币
  BKC: '0xFD886807575709490b3aE27d369372C288b99BaC',
  BKDAC: '0x8f97cd236fA90b66DdFC5410Dec8eFF0df527F2b',
  CAKE: '0x8d008B313C1d6C7fE2982F62d32Da7507cF43551'
};

