# 多币种套利交易机器人

一个用于 Polymarket 15分钟涨跌市场的多币种套利交易机器人，支持多种加密货币（BTC、ETH、SOL等）。

## 📋 项目概览

本机器人实现了多币种套利策略，功能包括：

- 监控交易所现货价格（Binance、Coinbase）
- 自动发现 Polymarket 交易量最大的活跃涨跌市场（使用 Series API）
- 监控 Polymarket 市场价格并检测套利机会
- 检测价格差异并执行套利交易
- 通过仓位限制和资金分配管理风险
- 并发支持多种资产（BTC、ETH、SOL等）

## 🎯 策略原理

机器人在以下情况下检测套利机会：

1. **现货价格变动** 显示方向（上涨或下跌）
2. **Polymarket 价格** 尚未调整（价格滞后）
3. **预期利润** 超过最低阈值（默认 1.5%）

示例：
- 比特币现货价格上涨 → 预期上涨概率：60%
- Polymarket 上涨价格仍为：45%
- 机会：以 45% 买入上涨，预期达到 60% → 约 33% 的利润潜力

## 🚀 快速开始

### 前置条件

- Node.js 18+ 和 npm
- MongoDB（本地或 Atlas）
- 包含 USDC 和 POL（用于 Gas）的 Polygon 钱包
- Polymarket 账户

### 安装

```bash
# 克隆或进入项目目录
cd multi-asset-arbitrage-bot

# 安装依赖
npm install

# 复制环境变量文件
cp .env.example .env

# 编辑 .env 配置文件
nano .env
```

### 配置

编辑 `.env` 文件：

```env
# 必需配置
POLYMARKET_PRIVATE_KEY=your_private_key_here
MONGODB_URI=mongodb://localhost:27017/arbitrage_bot

# 交易配置
TOTAL_CAPITAL=10000
MIN_PROFIT_THRESHOLD=0.015  # 1.5%
MAX_POSITION_SIZE=1000
ASSETS=BTC,ETH,SOL

# 可选配置
CHECK_INTERVAL=100  # 毫秒
LOG_LEVEL=info
```

### 运行

```bash
# 开发模式
npm run dev

# 生产模式（需要先编译）
npm run build
npm start
```

## 📁 项目结构

```
multi-asset-arbitrage-bot/
├── src/
│   ├── config/           # 配置管理
│   ├── services/         # 核心服务
│   │   ├── data-collector.ts      # 价格数据采集
│   │   ├── arbitrage-detector.ts  # 套利机会检测
│   │   ├── trade-executor.ts      # 交易执行
│   │   ├── risk-manager.ts        # 风险管理
│   │   └── market-finder.ts       # 市场发现
│   ├── types/            # TypeScript 类型定义
│   ├── utils/            # 工具函数（日志等）
│   └── index.ts          # 主程序入口
├── .env.example          # 环境变量模板
├── package.json
├── tsconfig.json
└── README.md
```

## 🔍 市场发现机制

机器人使用 **Polymarket Series API** 自动发现每个资产的最佳交易市场。这是推荐的方法，具有以下优势：

### 工作原理

1. **Series API 查找**
   - 通过已知的 Series ID（BTC: 41, ETH: 40, SOL: 10086）获取系列中的所有事件
   - 筛选条件：`active: true`、`closed: false`、ticker 匹配对应资产前缀

2. **选择最佳市场**
   - 按交易量（volume）排序，自动选择流动性最好的市场
   - 确保找到的是当前最活跃、最可能盈利的市场

3. **获取交易信息**
   - 通过 Events Slug API 获取市场详细信息
   - 提取 CLOB Token IDs（用于实际交易）
   - 提取 outcomes（Up/Down）和对应的价格

4. **缓存机制**
   - 市场信息缓存 1 小时，减少 API 调用
   - 缓存过期后自动刷新

### API 端点

- **Series API**: `https://gamma-api.polymarket.com/series/{seriesId}`
- **Events Slug API**: `https://gamma-api.polymarket.com/events/slug/{slug}`

### 示例数据

找到的市场数据示例：
```json
{
  "slug": "bitcoin-up-or-down-on-december-29",
  "volume": 105270.19,
  "liquidity": 24711.24,
  "tokenIds": {
    "Up": "115193106500252441347057856539225168339065498062654799670373647667592722696153",
    "Down": "96721129208555015655925071172981183153294316077748837136764608376761420027366"
  }
}
```

### 向后兼容

如果 Series API 查找失败（例如网络问题或未配置的资产），机器人会自动回退到通用的市场列表方法，确保兼容性。

## 🔧 核心组件

### 1. 数据采集器 (`data-collector.ts`)

- 从交易所获取现货价格（Binance/Coinbase）
- 获取 Polymarket 市场价格
- 维护价格历史用于概率计算

### 2. 套利检测器 (`arbitrage-detector.ts`)

- 根据现货价格变动计算预期概率
- 与 Polymarket 价格对比
- 识别盈利机会
- 在执行前验证机会

### 3. 交易执行器 (`trade-executor.ts`)

- 在 Polymarket CLOB 上执行买卖订单
- 使用 Polymarket 官方 TypeScript 客户端
- 处理订单匹配和执行

### 4. 风险管理器 (`risk-manager.ts`)

- 管理每个资产的资金分配
- 执行仓位限制
- 监控总风险敞口
- 处理止损和止盈

### 5. 市场发现器 (`market-finder.ts`)

- 使用 **Polymarket Series API** 精准查找交易量最大的活跃市场
- 通过事件 Slug 获取详细的 Token IDs
- 自动缓存市场信息（1小时有效期）
- 支持 BTC、ETH、SOL 等资产的自动发现
- 如果 Series API 失败，自动回退到通用市场列表方法（向后兼容）

**市场查找流程：**
1. 通过 Series API (`/series/{seriesId}`) 获取系列中的所有事件
2. 筛选符合条件的活跃市场（`active: true`, `closed: false`, ticker 匹配）
3. 按交易量排序，选择流动性最好的市场
4. 通过 Events Slug API (`/events/slug/{slug}`) 获取详细信息和 CLOB Token IDs
5. 提取 UP 和 DOWN 的 Token IDs 用于交易

**支持的系列：**
- BTC: Series ID `41`
- ETH: Series ID `40`
- SOL: Series ID `10086`

## ⚙️ 配置选项

### 资产配置

每个资产可以单独配置：

```env
# BTC 特定设置
BTC_MIN_PROFIT=0.015
BTC_MAX_SIZE=1000
BTC_VOLATILITY=1.0

# ETH 特定设置
ETH_MIN_PROFIT=0.015
ETH_MAX_SIZE=1000
ETH_VOLATILITY=1.1

# SOL 特定设置（波动性更高）
SOL_MIN_PROFIT=0.02
SOL_MAX_SIZE=800
SOL_VOLATILITY=1.3
```

### 风险管理

```env
# 风险敞口限制
MAX_TOTAL_EXPOSURE=0.8          # 最大 80% 资金使用
MAX_SINGLE_ASSET_EXPOSURE=0.4   # 每个资产最大 40%
MAX_CORRELATION_RISK=0.6        # 相关资产（BTC+ETH）最大 60%

# 止损
ENABLE_STOP_LOSS=true
STOP_LOSS_PCT=0.05              # 5% 止损
```

## 📊 工作原理

1. **初始化**
   - 连接到 MongoDB
   - 通过 Series API 为启用的资产查找交易量最大的活跃市场
   - 提取 CLOB Token IDs（UP 和 DOWN）
   - 设置资金分配

2. **监控循环**（默认每 100 毫秒）
   - 对每个资产：
     - 从交易所获取现货价格
     - 获取 Polymarket 涨跌价格
     - 计算预期概率
     - 检测套利机会
     - 如果盈利且符合风险限制，则执行交易
   - 检查现有仓位的退出机会

3. **交易执行**
   - 验证机会
   - 检查风险限制
   - 分配资金
   - 执行买单
   - 跟踪仓位

4. **仓位管理**
   - 监控开放仓位
   - 更新当前价格
   - 检查止损和止盈
   - 在适当时关闭仓位

## ⚠️ 风险警告

- **高风险**：这是一个高频交易机器人，风险很高
- **市场风险**：套利机会可能很快消失
- **技术风险**：API 故障、网络问题等
- **流动性风险**：市场可能没有足够的流动性
- **Gas 费用**：Polygon Gas 费用会随交易数量累积

**请先用小资金测试，充分验证后再扩大规模！**

## 🔍 监控

机器人记录重要事件：

- ✅ 机会检测
- 💰 交易执行
- 📊 风险指标
- ⚠️ 警告和错误

使用 `LOG_LEVEL=debug` 查看详细日志。

## 🛠️ 开发

```bash
# 运行测试
npm test

# 代码检查
npm run lint

# 代码格式化
npm run format

# 编译 TypeScript
npm run build
```

## 📝 注意事项

- **市场自动发现**：机器人会自动查找交易量最大的活跃市场，无需手动配置
- **Token ID vs Market ID**：机器人使用 CLOB Token ID（而非 Market ID）进行交易，这是正确的做法
- **市场缓存**：市场信息会被缓存 1 小时，如果需要强制刷新可以重启机器人
- **系列支持**：目前支持 BTC、ETH、SOL 的自动发现，其他资产（BNB、AVAX、MATIC）会回退到通用市场列表方法
- **余额检查**：在交易前实施余额检查
- **授权额度**：确保为 Polymarket 合约设置了 USDC 授权额度

## 🤝 贡献

欢迎贡献！请：

1. 充分测试
2. 为新功能添加测试
3. 更新文档
4. 遵循 TypeScript 最佳实践

## 📄 许可证

MIT

## ⚡ 性能优化建议

- **使用低延迟 RPC 节点（或自建节点）**
  - 普通公共节点延迟：100-500ms
  - 自建节点延迟：10-50ms
  - 延迟改善可以提升 20-30% 的实际利润
  - 详见 `RPC节点说明.md`
- 降低 `CHECK_INTERVAL` 以加快检测速度（但注意 API 速率限制）
- 使用 WebSocket 连接获取实时价格（未来增强）
- 监控 MongoDB 性能

## 🚧 未来增强功能

- [ ] WebSocket 实时价格流
- [ ] 历史回测
- [ ] 高级概率模型
- [ ] 投资组合优化
- [ ] Web 仪表板
- [ ] Telegram 通知
- [ ] 多交易所支持（更多交易所）

---

**免责声明**：此机器人仅供教育用途。交易涉及风险。使用需自担风险。
