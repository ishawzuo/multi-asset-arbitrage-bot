/**
 * 多币种套利交易机器人的类型定义
 */

export type AssetSymbol = 'BTC' | 'ETH' | 'SOL' | 'BNB' | 'AVAX' | 'MATIC';

export interface AssetConfig {
  symbol: AssetSymbol;
  spotSymbol: string; // 交易所交易对（例如：'BTC/USDT'）
  upMarketId?: string; // Polymarket 上涨市场 ID
  downMarketId?: string; // Polymarket 下跌市场 ID
  minProfitThreshold: number; // 最小利润百分比（例如：0.015 = 1.5%）
  maxPositionSize: number; // 最大仓位规模（USD）
  volatilityFactor: number; // 波动性调整因子
  enabled: boolean; // 是否启用此资产
}

export interface PriceData {
  asset: AssetSymbol;
  spotPrice: number;
  timestamp: number;
}

export interface PolymarketPriceData {
  marketId: string;
  asset: AssetSymbol;
  marketType: 'UP' | 'DOWN';
  price: number;
  bidPrice: number;
  askPrice: number;
  volume24h?: number;
  timestamp: number;
}

export interface ArbitrageOpportunity {
  asset: AssetSymbol;
  marketType: 'UP' | 'DOWN';
  side: 'BUY' | 'SELL';
  currentPrice: number;
  expectedPrice: number;
  profitPct: number;
  size: number; // 仓位规模（USD）
  tokenId?: string; // Polymarket token ID
  marketId?: string; // Polymarket 市场 ID
  timestamp: number;
  confidence: number; // 置信度分数（0-1）
}

export interface Position {
  asset: AssetSymbol;
  marketType: 'UP' | 'DOWN';
  tokenId: string;
  marketId?: string; // Polymarket 市场 ID（可选，用于价格查询）
  size: number; // 代币数量
  entryPrice: number;
  currentPrice: number;
  entryValue: number; // 入场时的 USD 价值
  currentValue: number; // 当前的 USD 价值
  profitLoss: number; // 盈亏（USD）
  profitLossPct: number; // 盈亏百分比
  timestamp: number;
  status: 'OPEN' | 'CLOSED' | 'PENDING';
}

export interface CapitalAllocation {
  asset: AssetSymbol;
  allocated: number; // 已分配资金（USD）
  used: number; // 当前使用资金（USD）
  available: number; // 可用资金（USD）
  percentage: number; // 占总资金百分比
}

export interface TradeResult {
  success: boolean;
  orderId?: string;
  transactionHash?: string;
  filledSize?: number;
  filledPrice?: number;
  error?: string;
  timestamp: number;
}

export interface RiskMetrics {
  totalExposure: number; // 总风险敞口（USD）
  totalExposurePct: number; // 占总资金百分比
  assetExposures: Map<AssetSymbol, number>;
  correlationRisk: number;
  openPositions: number;
  totalPnL: number;
}
