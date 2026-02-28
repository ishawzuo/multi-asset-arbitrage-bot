/**
 * 多币种套利交易机器人的类型定义
 */
export type AssetSymbol = 'BTC' | 'ETH' | 'SOL' | 'BNB' | 'AVAX' | 'MATIC';
export interface AssetConfig {
    symbol: AssetSymbol;
    spotSymbol: string;
    upMarketId?: string;
    downMarketId?: string;
    minProfitThreshold: number;
    maxPositionSize: number;
    volatilityFactor: number;
    enabled: boolean;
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
    size: number;
    tokenId?: string;
    marketId?: string;
    timestamp: number;
    confidence: number;
}
export interface Position {
    asset: AssetSymbol;
    marketType: 'UP' | 'DOWN';
    tokenId: string;
    marketId?: string;
    size: number;
    entryPrice: number;
    currentPrice: number;
    entryValue: number;
    currentValue: number;
    profitLoss: number;
    profitLossPct: number;
    timestamp: number;
    status: 'OPEN' | 'CLOSED' | 'PENDING';
}
export interface CapitalAllocation {
    asset: AssetSymbol;
    allocated: number;
    used: number;
    available: number;
    percentage: number;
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
    totalExposure: number;
    totalExposurePct: number;
    assetExposures: Map<AssetSymbol, number>;
    correlationRisk: number;
    openPositions: number;
    totalPnL: number;
}
//# sourceMappingURL=index.d.ts.map