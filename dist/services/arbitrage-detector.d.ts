/**
 * 套利检测服务
 * 通过对比现货价格和 Polymarket 价格检测套利机会
 */
import { ArbitrageOpportunity, AssetSymbol, PriceData, PolymarketPriceData, AssetConfig } from '../types';
export declare class ArbitrageDetector {
    /**
     * 根据现货价格变动计算预期概率
     */
    private calculateExpectedProbability;
    /**
     * 根据机会计算仓位规模
     */
    private calculatePositionSize;
    /**
     * 检测套利机会
     */
    detect(asset: AssetSymbol, spotPriceData: PriceData, upPriceData: PolymarketPriceData | null, downPriceData: PolymarketPriceData | null, priceHistory: number[], config: AssetConfig, availableCapital: number): ArbitrageOpportunity[];
    /**
     * 在执行前验证机会
     */
    validate(opportunity: ArbitrageOpportunity, config: AssetConfig): boolean;
}
//# sourceMappingURL=arbitrage-detector.d.ts.map