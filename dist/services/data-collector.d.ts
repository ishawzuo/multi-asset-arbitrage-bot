/**
 * 数据采集服务
 * 从交易所和 Polymarket 采集价格数据
 */
import { PriceData, PolymarketPriceData, AssetSymbol } from '../types';
export declare class DataCollector {
    private exchanges;
    private priceHistory;
    private mockPrices;
    private mockMode;
    constructor();
    /**
     * 从交易所获取现货价格
     */
    getSpotPrice(asset: AssetSymbol, symbol: string): Promise<PriceData>;
    /**
     * 获取 Polymarket 市场价格
     * 注意：marketId 应该是 tokenId（用于交易），而不是市场 ID
     */
    getPolymarketPrice(tokenId: string, asset: AssetSymbol, marketType: 'UP' | 'DOWN', clobClient?: any): Promise<PolymarketPriceData | null>;
    /**
     * 获取资产的价格历史
     */
    getPriceHistory(asset: AssetSymbol): number[];
    /**
     * 设置模拟价格（用于测试）
     * @param asset 资产符号
     * @param price 模拟价格
     */
    setMockPrice(asset: AssetSymbol, price: number): void;
    /**
     * 模拟价格变动（用于测试套利流程）
     * 这个方法会：
     * 1. 如果还没有历史，创建历史数据（15个周期前是旧价格）
     * 2. 计算新价格（基于变动百分比）
     * 3. 设置模拟价格，使套利检测器能够检测到变动
     *
     * @param asset 资产符号
     * @param basePrice 基准价格（15个周期前的价格）
     * @param changePct 价格变动百分比（例如：0.05 = 上涨5%，-0.03 = 下跌3%）
     * @param periods 模拟的周期数（默认15，用于模拟15分钟前的价格）
     */
    simulatePriceChange(asset: AssetSymbol, basePrice: number, changePct: number, periods?: number): Promise<void>;
    /**
     * 启用或禁用模拟模式
     */
    setMockMode(enabled: boolean): void;
    /**
     * 清除模拟价格
     */
    clearMockPrice(asset?: AssetSymbol): void;
}
//# sourceMappingURL=data-collector.d.ts.map