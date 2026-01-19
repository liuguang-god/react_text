## 测试文档（参考 Uniswap `Positions` 结构）

本项目当前实现的是 **PancakeSwap V2（BSC Testnet）风格的 LP Position**：  
在 Uniswap V3 中 Position 是 NFT；在 V2 中 **Position ≈ 你在某个 Pair 合约里的 LP Token 余额**。

### 1) 环境准备
- **Node.js**：建议 18+
- **钱包**：MetaMask
- **网络**：BSC Testnet（ChainId=97）

### 2) 启动项目
在 `my-app/` 目录执行：

```bash
npm install
npm run dev
```

### 3) MetaMask 网络配置
项目会尝试自动提示切换到 BSC Testnet。若需要手动添加：
- **Network name**: BSC Testnet
- **Chain ID**: 97
- **RPC URL**: `https://data-seed-prebsc-1-s1.binance.org:8545/`
- **Block explorer**: `https://testnet.bscscan.com/`

### 4) 可测试功能清单（与 Uniswap /positions 对齐）
你可以参考 Uniswap 的结构页面：`https://app.uniswap.org/positions`（功能结构参考）。

#### A. 钱包连接
- 右上角点击 **连接**
- 若网络不正确，会出现 **切换网络** 按钮

验收点：
- Header 显示账户短地址
- 能切换到 BSC Testnet

#### B. Pools 列表（只读可测）
进入 **Pools** 页面：
- 即使 MetaMask 没切到 BSC Testnet，也应该能加载/显示（因为现在读取走只读 RPC）

验收点：
- 能看到流动池列表（若 testnet 当前没有 Pair，则显示“暂无流动池数据”）

#### C. New position（创建流动性）
入口：
- Header 里的 **New position**
- 或 `/add-liquidity`

步骤：
1. 选择 TokenA / TokenB
2. 输入金额
3. 若提示需要授权：点击 **授权 TokenA / 授权 TokenB**
4. 授权完成后点击 **确认创建**

验收点：
- 授权按钮出现/消失逻辑正确
- “确认创建”能发起交易并成功（需要账户有测试网 BNB gas）

#### D. Positions（查看持仓）
入口：
- Header 里的 **Positions**
- 或 `/positions`

验收点：
- 已连接钱包时，能看到持仓列表（myPools）
- 每条持仓可点击 **查看**（跳转 pool 详情）
- 每条持仓可点击 **移除**

#### E. Remove（移除流动性）
入口：
- `/remove-liquidity/:pairAddress`
- 或 Positions 里点击“移除”

步骤：
1. 选择移除比例（滑块）
2. 若提示需要授权：点击 **授权 LP 代币**
3. 点击 **确认移除**

验收点：
- 能发起 removeLiquidity 交易
- 成功后回到 `/positions`

### 5) 常见问题排查
#### 5.1 报错 bad address checksum
已修复：对所有 0x 地址会做 normalize（先转小写再 checksum 化），并修复了预置代币地址的大小写问题。

#### 5.2 连接钱包成功，但 Pools/Positions 没数据
可能原因：
- BSC Testnet 当前 `Factory.allPairsLength()` 返回 0（测试网没有 Pair）
- 你还未创建过流动性头寸

解决建议：
- 先走 **New position** 创建一次流动性，再去 Positions 查看

#### 5.3 交易无法发起/一直失败
检查：
- MetaMask 是否已切换到 **BSC Testnet**
- 账户是否有足够 BNB 支付 gas（需要去测试网水龙头领取）
- 代币是否真实存在且你有余额（否则 addLiquidity 会失败）


