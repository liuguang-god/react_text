# BeehiveSwap - BSC DEX

🐝 基于 BSC 测试网和 PancakeSwap V2 协议的去中心化交易所前端

## 🌟 功能特性

- ✅ **钱包连接**: MetaMask 钱包集成
- ✅ **网络切换**: 自动切换到 BSC 测试网
- ✅ **流动池管理**: 查看所有流动池及详细信息
- ✅ **添加流动性**: 为代币对提供流动性
- ✅ **代币管理**: 预定义代币 + 自定义导入
- ✅ **APR/TVL 计算**: 实时显示收益率和锁仓价值
- ✅ **我的资金池**: 查看用户参与的流动池
- ✅ **流动池详情**: 详细统计和图表展示

## 🛠️ 技术栈

- **前端框架**: React 18 + TypeScript + Vite
- **区块链**: ethers.js v6
- **UI 样式**: Tailwind CSS (深色主题)
- **路由**: React Router v6
- **图标**: React Icons
- **协议**: PancakeSwap V2 (BSC 测试网)

## 📦 安装依赖

```bash
npm install
```

## 🚀 启动开发服务器

```bash
npm run dev
```

访问 `http://localhost:5173` 查看应用

## 🔧 BSC 测试网配置

### 网络信息
- **链 ID**: 97
- **RPC URL**: https://data-seed-prebsc-1-s1.binance.org:8545/
- **区块浏览器**: https://testnet.bscscan.com/
- **测试水龙头**: https://testnet.bnbchain.org/faucet-smart

### 合约地址
- **Router**: `0xD99D1c33F9fC3444f8101754aBC46c52416550D1`
- **Factory**: `0x6725F303b657a9451d8BA641348b6761A6CC7a17`
- **WBNB**: `0xae13d989daC2f0dEBFf460aC112a837C89BAa7cd`

## 📁 项目结构

```
src/
├── components/          # UI组件
│   ├── common/         # 通用组件 (Button, Card, Modal等)
│   ├── wallet/         # 钱包相关组件
│   ├── layout/         # 布局组件
│   ├── pool/           # 流动池组件
│   ├── liquidity/      # 流动性操作组件
│   └── token/          # 代币管理组件
├── contexts/           # React Context
│   └── Web3Context.tsx # Web3连接状态管理
├── hooks/              # 自定义Hooks
│   ├── useWeb3.ts      # Web3连接Hook
│   └── useDebounce.ts  # 防抖Hook
├── services/           # 业务逻辑层
│   ├── web3Service.ts       # Web3基础服务
│   ├── contractService.ts   # 合约调用服务
│   ├── tokenService.ts      # 代币服务
│   └── storageService.ts    # 本地存储服务
├── utils/              # 工具函数
│   ├── constants.ts         # 常量配置
│   ├── contracts.ts         # 合约ABI
│   ├── predefinedTokens.ts  # 预定义代币列表
│   ├── formatters.ts        # 数据格式化
│   ├── validators.ts        # 输入验证
│   └── calculations.ts      # 计算函数
├── pages/              # 页面组件
│   └── Home.tsx       # 首页
├── App.tsx            # 应用主组件
└── main.tsx           # 应用入口
```

## 🎨 UI 设计

### 颜色系统
- **背景色**: 深色主题 (#0A0E13, #151A23, #1F2633)
- **强调色**: 金色 (#F0B90B), 绿色 (#0ECB81), 红色 (#F6465D), 蓝色 (#3B82F6)
- **文字色**: 白色 (#FFFFFF), 浅灰 (#B7BDC6), 深灰 (#5E6673)

### 设计原则
- 📱 移动端优先（320px起）
- 🎴 卡片式布局
- ✨ 流畅的动画和过渡效果
- 🌑 深色主题，护眼舒适

## 🔐 安全注意事项

⚠️ **本项目仅用于BSC测试网，不要在主网使用！**

- 仅连接 BSC 测试网（Chain ID: 97）
- 使用测试代币，无实际价值
- 不要将主网私钥导入测试环境

## 📝 开发进度

- [x] 项目初始化和依赖安装
- [x] 配置文件（常量、合约ABI、Tailwind配置）
- [x] Web3基础设施（Context、钱包连接）
- [x] 通用UI组件（Button、Card、Modal等）
- [x] 代币系统（服务、导入、列表）
- [x] 流动池服务和列表展示
- [x] 添加流动性完整流程
- [x] 流动池详情页面
- [x] 我的资金池管理
- [x] 完整路由和页面集成
- [x] 文档完善

**项目已完成所有核心功能！** 🎉

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

---

**重要提示**: 这是一个教育项目，仅在测试网上使用。请勿在生产环境或主网上使用未经审计的代码。
