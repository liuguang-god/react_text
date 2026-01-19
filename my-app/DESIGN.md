# BeehiveSwap - BSC DEX 详细设计文档

## 一、项目概述

### 1.1 项目简介
BeehiveSwap 是一个基于 BSC（币安智能链）测试网的去中心化交易所（DEX）前端应用，采用 PancakeSwap V2 协议（Uniswap V2 兼容），支持流动性管理和代币交易功能。

### 1.2 技术选型理由
- **React 18 + TypeScript**: 提供类型安全和最新的React特性
- **Vite**: 快速的开发构建工具
- **ethers.js v6**: 强大的以太坊区块链交互库
- **Tailwind CSS**: 快速构建自定义UI，支持深色主题
- **React Router v6**: 现代化的路由解决方案

## 二、系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                      用户界面层 (UI Layer)                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  首页    │  │ 流动池   │  │添加流动性│  │ 代币管理 │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────────┐
│                     组件层 (Components)                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  通用    │  │  钱包    │  │  流动池  │  │  代币    │   │
│  │  组件    │  │  组件    │  │  组件    │  │  组件    │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────────┐
│                   状态管理层 (State Management)              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │Web3      │  │ Token    │  │  Pool    │  │   UI     │   │
│  │Context   │  │ Context  │  │ Context  │  │ Context  │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────────┐
│                     业务逻辑层 (Services)                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Web3     │  │ Contract │  │  Token   │  │  Pair    │   │
│  │ Service  │  │ Service  │  │ Service  │  │ Service  │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                          │
┌─────────────────────────────────────────────────────────────┐
│                   区块链交互层 (Blockchain)                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ MetaMask │  │  Router  │  │ Factory  │  │   Pair   │   │
│  │  钱包    │  │  合约    │  │  合约    │  │  合约    │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
└─────────────────────────────────────────────────────────────┘
                          │
                  ┌───────────────┐
                  │  BSC 测试网   │
                  └───────────────┘
```

### 2.2 数据流向

```
用户操作 → UI组件 → Hooks → Context → Services → 智能合约 → 区块链
                                      ↓
                                   本地存储
```

## 三、核心模块设计

### 3.1 Web3 连接模块

#### 功能说明
负责钱包连接、账户管理、网络切换等基础功能。

#### 核心文件
- `src/contexts/Web3Context.tsx` - Web3状态管理
- `src/services/web3Service.ts` - Web3基础服务
- `src/hooks/useWeb3.ts` - Web3连接Hook

#### 状态管理
```typescript
interface Web3State {
  account: string | null;        // 当前账户地址
  chainId: number | null;        // 当前链ID
  balance: bigint;               // BNB余额
  isConnecting: boolean;         // 连接中状态
  isConnected: boolean;          // 已连接状态
  error: string | null;          // 错误信息
}
```

#### 核心功能
1. **连接钱包**: 请求用户授权连接MetaMask
2. **断开连接**: 清除连接状态
3. **网络切换**: 自动切换到BSC测试网
4. **事件监听**: 监听账户和网络变化
5. **余额查询**: 实时获取账户余额

### 3.2 合约交互模块

#### 智能合约地址（BSC测试网）
```typescript
{
  ROUTER: '0xD99D1c33F9fC3444f8101754aBC46c52416550D1',
  FACTORY: '0x6725F303b657a9451d8BA641348b6761A6CC7a17',
  WBNB: '0xae13d989daC2f0dEBFf460aC112a837C89BAa7cd'
}
```

#### 合约ABI
项目包含以下合约的完整ABI：
- **ERC20**: 标准代币合约
- **Factory**: 创建和管理流动池对
- **Pair**: 流动池合约
- **Router**: 路由合约（添加/移除流动性、交换代币）

#### 核心服务
- `contractService.ts` - 通用合约调用服务
- `tokenService.ts` - 代币相关操作
- `pairService.ts` - 流动池相关操作（待实现）

### 3.3 代币管理模块

#### 三层数据源设计

**1. 预定义代币（PREDEFINED_TOKENS）**
```typescript
// BSC测试网常用代币
[
  { symbol: 'WBNB', address: '0xae13...', decimals: 18 },
  { symbol: 'BUSD', address: '0x8301...', decimals: 18 },
  { symbol: 'USDT', address: '0x7ef9...', decimals: 18 },
  { symbol: 'CAKE', address: '0x8d00...', decimals: 18 },
  { symbol: 'DAI', address: '0xEC5d...', decimals: 18 }
]
```

**2. 动态发现代币**
从流动池中自动提取代币信息。

**3. 用户导入代币**
用户可以手动导入自定义代币，数据存储在LocalStorage。

#### 代币信息接口
```typescript
interface Token {
  address: string;      // 合约地址
  symbol: string;       // 代币符号
  name: string;         // 代币名称
  decimals: number;     // 精度
  logoURI?: string;     // 图标URL
  isPredefined: boolean;// 是否预定义
}
```

### 3.4 UI组件系统

#### 通用组件
- **Button**: 支持多种样式变体（primary, secondary, blue, outline）
- **Card**: 卡片容器组件
- **Input**: 输入框，支持前缀、后缀、MAX按钮
- **Modal**: 模态框组件
- **Tabs**: 标签页切换组件
- **Loading**: 加载动画组件
- **Toast**: 消息提示组件

#### 设计规范

**颜色系统**:
```javascript
{
  // 背景色
  'bg-primary': '#0A0E13',      // 主背景
  'bg-secondary': '#151A23',    // 卡片背景
  'bg-tertiary': '#1F2633',     // 输入框背景
  
  // 强调色
  'accent-gold': '#F0B90B',     // 金色（按钮）
  'accent-green': '#0ECB81',    // 绿色（涨幅）
  'accent-red': '#F6465D',      // 红色（跌幅）
  'accent-blue': '#3B82F6',     // 蓝色（连接）
  
  // 文字色
  'text-primary': '#FFFFFF',    // 主文字
  'text-secondary': '#B7BDC6',  // 次文字
  'text-tertiary': '#5E6673',   // 辅助文字
}
```

**组件样式类**:
- `.btn-primary` - 主要按钮（金色）
- `.btn-secondary` - 次要按钮
- `.btn-blue` - 蓝色按钮
- `.card` - 卡片容器
- `.input-container` - 输入框容器
- `.input-base` - 输入框基础样式

## 四、工具函数库

### 4.1 数据格式化 (formatters.ts)
- `formatAddress()` - 地址缩短显示
- `formatTokenAmount()` - 代币数量格式化
- `formatUSD()` - USD金额格式化
- `formatLargeNumber()` - 大数字格式化（K/M/B）
- `formatPercentage()` - 百分比格式化
- `parseTokenAmount()` - 解析输入为BigInt

### 4.2 输入验证 (validators.ts)
- `isValidTokenAmount()` - 验证代币数量
- `isValidTokenAddress()` - 验证代币地址
- `isValidSlippage()` - 验证滑点设置
- `isValidTokenPair()` - 验证代币配对
- `sanitizeTokenAmount()` - 清理输入数据

### 4.3 计算函数 (calculations.ts)
- `calculateTokenAmount()` - 计算另一代币数量
- `calculatePrice()` - 计算价格比率
- `calculateMinAmount()` - 计算最小接受数量（滑点）
- `calculateAPR()` - 计算年化收益率
- `calculateAmountOut()` - 计算交易输出数量
- `calculatePriceImpact()` - 计算价格影响

### 4.4 本地存储 (storageService.ts)
- `getImportedTokens()` - 获取导入的代币
- `addImportedToken()` - 添加导入的代币
- `getSlippage()` / `setSlippage()` - 滑点设置
- `getDeadline()` / `setDeadline()` - 截止时间设置
- `getCachedData()` / `setCachedData()` - 数据缓存

## 五、核心业务流程

### 5.1 钱包连接流程

```
用户点击"连接钱包"
      ↓
检查MetaMask是否安装
      ↓
请求账户授权（eth_requestAccounts）
      ↓
获取账户地址、链ID、余额
      ↓
检查网络是否为BSC测试网
      ↓
  否 → 自动触发网络切换
      ↓
  是 → 连接成功，更新状态
      ↓
开始监听账户和网络变化
```

### 5.2 添加流动性流程（待实现）

```
步骤1: 选择代币对
  - 从列表选择代币A
  - 从列表选择代币B
  - 验证配对有效性
      ↓
步骤2: 输入数量
  - 输入代币A数量
  - 自动计算代币B数量（基于储备比率）
  - 显示价格信息和LP代币预估
      ↓
步骤3: 检查授权
  - 检查代币A授权额度
  - 如不足，请求授权（approve）
  - 检查代币B授权额度
  - 如不足，请求授权（approve）
      ↓
步骤4: 添加流动性
  - 调用Router.addLiquidity()
  - 等待交易确认
  - 显示成功消息
  - 刷新流动池列表
```

### 5.3 查询流动池流程（待实现）

```
获取Factory合约实例
      ↓
调用allPairsLength()获取总数
      ↓
遍历调用allPairs(index)获取地址
      ↓
对每个Pair地址：
  - 获取token0和token1地址
  - 获取储备量（getReserves）
  - 获取代币信息（symbol, name）
  - 计算TVL和APR
      ↓
返回流动池列表
      ↓
渲染到UI
```

## 六、状态管理设计

### 6.1 Context架构

```typescript
// Web3Context - 钱包和网络状态
{
  account, chainId, balance, isConnected,
  connect(), disconnect(), switchNetwork()
}

// TokenContext - 代币数据管理（待实现）
{
  tokens, importedTokens,
  addToken(), removeToken(), searchTokens()
}

// PoolContext - 流动池数据（待实现）
{
  pools, myPools, loading,
  refreshPools(), getUserPools()
}

// UIContext - UI状态（待实现）
{
  modals, toasts,
  showModal(), hideModal(), showToast()
}
```

### 6.2 数据缓存策略

- **流动池数据**: 缓存5分钟
- **代币信息**: 缓存24小时
- **价格数据**: 缓存1分钟
- **用户余额**: 实时更新（30秒轮询）

## 七、错误处理

### 7.1 常见错误类型

| 错误类型 | 错误代码 | 处理方式 |
|---------|---------|---------|
| 未安装MetaMask | - | 显示安装引导 |
| 用户拒绝连接 | 4001 | 提示用户授权 |
| 网络不匹配 | - | 自动触发网络切换 |
| 余额不足 | INSUFFICIENT_FUNDS | 高亮显示余额 |
| 交易失败 | - | 显示错误原因 |

### 7.2 错误提示设计

使用Toast组件显示不同类型的提示：
- **成功** (success): 绿色，显示成功消息和交易链接
- **错误** (error): 红色，显示错误原因
- **警告** (warning): 黄色，显示警告信息
- **信息** (info): 蓝色，显示普通信息

## 八、性能优化

### 8.1 代码层面
- 使用 `useMemo` 缓存计算结果
- 使用 `useCallback` 避免重复创建函数
- 使用 `React.lazy` 进行代码分割
- 防抖处理搜索输入

### 8.2 网络层面
- 批量调用合约方法（Multicall）
- 数据缓存减少RPC调用
- 本地存储用户配置

### 8.3 UI层面
- 虚拟滚动处理长列表
- 骨架屏加载状态
- 渐进式加载图片

## 九、安全考虑

### 9.1 合约交互安全
- ✅ 滑点保护（允许用户设置滑点容忍度）
- ✅ 交易截止时间设置
- ✅ 授权额度检查
- ✅ 地址验证

### 9.2 前端安全
- ✅ 输入验证和清理
- ✅ XSS防护（React自动转义）
- ✅ 敏感信息不存储在前端
- ✅ HTTPS连接

### 9.3 用户提示
- ⚠️ 仅在测试网使用
- ⚠️ 不要导入主网私钥
- ⚠️ 确认交易前仔细检查

## 十、待实现功能

### 10.1 核心功能
- [ ] 流动池服务和数据获取
- [ ] 流动池列表展示
- [ ] 添加流动性完整流程
- [ ] 移除流动性功能
- [ ] 流动池详情页面
- [ ] 我的资金池管理

### 10.2 高级功能
- [ ] 代币交换（Swap）
- [ ] 价格图表展示
- [ ] 交易历史记录
- [ ] 多语言支持
- [ ] 暗色/亮色主题切换

### 10.3 优化项
- [ ] 性能优化和代码分割
- [ ] 单元测试
- [ ] E2E测试
- [ ] 文档完善

## 十一、部署说明

### 11.1 构建生产版本
```bash
npm run build
```

### 11.2 部署到静态服务器
构建产物在 `dist` 目录，可部署到：
- Vercel
- Netlify
- GitHub Pages
- IPFS

### 11.3 环境变量配置
无需环境变量，所有配置在代码中硬编码（测试网地址）。

## 十二、常见问题

### Q1: 为什么选择BSC测试网？
A: BSC测试网交易费用低廉，适合开发和测试，且与以太坊生态兼容。

### Q2: 如何获取测试BNB？
A: 访问 https://testnet.bnbchain.org/faucet-smart 获取测试BNB。

### Q3: PancakeSwap V2和Uniswap V2有什么关系？
A: PancakeSwap V2是Uniswap V2的分叉，协议完全兼容，只是部署在BSC上。

### Q4: 为什么使用ethers.js v6？
A: v6版本提供了更好的TypeScript支持和现代化的API设计。

## 十三、技术文档参考

- [ethers.js文档](https://docs.ethers.org/v6/)
- [PancakeSwap文档](https://docs.pancakeswap.finance/)
- [BSC文档](https://docs.bnbchain.org/)
- [Tailwind CSS文档](https://tailwindcss.com/docs)

---

**文档版本**: 1.0
**最后更新**: 2026-01-10
**作者**: BeehiveSwap开发团队

