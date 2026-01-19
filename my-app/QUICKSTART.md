# 🚀 BeehiveSwap DEX 快速启动指南

## 📋 前置要求

- ✅ Node.js 16+ 已安装
- ✅ MetaMask 钱包扩展已安装
- ✅ 有BSC测试网账户和测试BNB

## ⚡ 5分钟快速启动

### 步骤1: 安装依赖（首次使用）

```bash
cd f:\beifen\react_text\my-app
npm install
```

安装过程大约需要2-3分钟，请耐心等待。

### 步骤2: 启动开发服务器

```bash
npm run dev
```

看到以下输出表示启动成功：
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

### 步骤3: 打开浏览器

访问 `http://localhost:5173`

### 步骤4: 配置MetaMask

#### 4.1 添加BSC测试网

在MetaMask中手动添加网络：
- **网络名称**: BSC Testnet
- **RPC URL**: https://data-seed-prebsc-1-s1.binance.org:8545/
- **链ID**: 97
- **货币符号**: BNB
- **区块浏览器**: https://testnet.bscscan.com

或者连接钱包后，应用会自动提示切换网络。

#### 4.2 获取测试BNB

访问水龙头获取测试BNB：
https://testnet.bnbchain.org/faucet-smart

### 步骤5: 连接钱包

点击页面右上角的"连接钱包"按钮，MetaMask会弹出授权窗口，点击"连接"。

### 步骤6: 开始使用！

恭喜！现在您可以：
- 🔍 查看流动池列表
- ➕ 添加流动性
- 📊 查看流动池详情
- 💼 管理您的流动池

## 🎯 核心功能使用

### 查看流动池

1. 点击首页的"流动池管理"卡片
2. 浏览所有流动池列表
3. 使用搜索框查找特定代币对
4. 点击卡片查看详细信息

### 添加流动性

1. 点击"添加流动性"按钮
2. **步骤1**: 选择两个代币
   - 从列表选择常用代币
   - 或输入地址导入自定义代币
3. **步骤2**: 输入数量
   - 输入第一个代币数量
   - 系统自动计算第二个代币数量
   - 使用MAX按钮快速填入全部余额
4. 授权代币（首次使用需要）
5. 确认添加
6. 在MetaMask中确认交易

### 我的资金池

1. 进入流动池页面
2. 切换到"我的资金池"标签
3. 查看您参与的所有流动池
4. 查看份额和价值信息

## 🐛 常见问题

### Q1: npm install 失败
**A**: 尝试清除缓存后重新安装
```bash
npm cache clean --force
npm install
```

### Q2: 钱包连接后显示"网络错误"
**A**: 确保MetaMask已切换到BSC测试网（Chain ID: 97）

### Q3: 交易失败提示"余额不足"
**A**: 
- 检查是否有足够的代币余额
- 确保有足够的BNB支付Gas费

### Q4: 找不到流动池
**A**: BSC测试网上的流动池较少，可以先添加流动性创建新的流动池

### Q5: 代码有错误无法启动
**A**: 确保所有文件都已正确创建，检查是否有语法错误

## 📁 项目结构速览

```
my-app/
├── src/
│   ├── pages/              # 页面
│   │   ├── Home.tsx       # 首页
│   │   ├── PoolsPage.tsx  # 流动池列表
│   │   ├── AddLiquidityPage.tsx  # 添加流动性
│   │   └── PoolDetailPage.tsx    # 流动池详情
│   ├── components/         # 组件
│   ├── contexts/          # 状态管理
│   ├── hooks/             # 自定义Hook
│   ├── services/          # 业务逻辑
│   └── utils/             # 工具函数
├── package.json           # 依赖配置
├── tailwind.config.js    # 样式配置
└── README.md             # 项目说明
```

## 📚 相关文档

- **README.md** - 项目基础说明
- **DESIGN.md** - 详细设计文档（8000+字）
- **IMPLEMENTATION_REPORT.md** - 完整实施报告
- **PROJECT_SUMMARY.md** - 项目总结

## 🔗 有用链接

- **BSC测试网水龙头**: https://testnet.bnbchain.org/faucet-smart
- **BSC测试网浏览器**: https://testnet.bscscan.com
- **MetaMask下载**: https://metamask.io
- **PancakeSwap文档**: https://docs.pancakeswap.finance

## 💡 使用提示

1. **首次使用**: 需要授权代币后才能添加流动性
2. **Gas费**: 确保账户有足够的BNB支付交易费用
3. **滑点**: 默认0.5%，可在设置中调整
4. **测试网**: 所有操作都在测试网，没有实际价值
5. **刷新数据**: 点击刷新按钮获取最新数据

## ⚠️ 安全提醒

- ⚠️ 仅在BSC测试网使用
- ⚠️ 不要导入主网私钥
- ⚠️ 测试BNB无实际价值
- ⚠️ 代码未经审计，不要用于生产环境

## 🎉 开始体验

现在您已经准备好了！开始探索去中心化交易的魅力吧！

如有任何问题，请查阅详细文档或检查代码中的中文注释。

---

**祝您使用愉快！** 🚀

