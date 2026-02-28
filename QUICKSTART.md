# 快速开始指南

## 环境变量

在项目根目录创建 `.env` 文件，包含以下变量：

```env
# Polymarket 配置
POLYMARKET_PRIVATE_KEY=your_private_key_here
POLYMARKET_RPC_URL=https://polygon-rpc.com
POLYMARKET_CHAIN_ID=137

# 交易所 API 密钥（可选，用于提高速率限制）
BINANCE_API_KEY=
BINANCE_API_SECRET=
COINBASE_API_KEY=
COINBASE_API_SECRET=

# MongoDB 配置
MONGODB_URI=mongodb://localhost:27017/arbitrage_bot

# 交易配置
TOTAL_CAPITAL=10000
MIN_PROFIT_THRESHOLD=0.015
MAX_POSITION_SIZE=1000
MAX_TOTAL_EXPOSURE=0.8

# 资产配置（逗号分隔）
ASSETS=BTC,ETH,SOL

# 监控配置
CHECK_INTERVAL=100
LOG_LEVEL=info

# 风险管理
MAX_SINGLE_ASSET_EXPOSURE=0.4
MAX_CORRELATION_RISK=0.6
ENABLE_STOP_LOSS=true
STOP_LOSS_PCT=0.05
```

## 设置步骤

1. **安装依赖**
   ```bash
   npm install
   ```

2. **配置环境**
   - 将上述环境变量复制到 `.env` 文件
   - 设置您的 `POLYMARKET_PRIVATE_KEY`
   - 配置 MongoDB 连接（详见 `MongoDB安装指南.md`）
     - 推荐：使用 MongoDB Atlas 免费套餐（5分钟完成）
     - 或：本地 Docker 安装

3. **运行机器人**
   ```bash
   # 开发模式
   npm run dev
   
   # 生产模式
   npm run build
   npm start
   ```

## 重要提示

- 确保您的 Polygon 钱包中有 USDC 和 POL（用于 Gas 费）
- 为 Polymarket 合约设置 USDC 授权额度
- 先用小资金进行测试
- 监控日志中的错误和机会
