/**
 * 市场发现服务
 * 使用 Polymarket Series API 查找并缓存资产的交易量最大的活跃市场
 */
import { AssetSymbol } from '../types';
export declare class MarketFinder {
    private marketCache;
    private gammaApiUrl;
    private cacheTimeout;
    /**
     * 通过 Series API 查找交易量最大的活跃市场
     * 这是推荐的方法，因为更精准且能自动找到流动性最好的市场
     */
    private findMarketsBySeries;
    /**
     * 查找资产的市场 ID（Token IDs）
     * 优先使用 Series API 方法，如果失败则回退到通用市场列表方法
     */
    findMarkets(asset: AssetSymbol): Promise<{
        upMarketId?: string;
        downMarketId?: string;
    }>;
    /**
     * 通过市场列表查找市场（备用方法，向后兼容）
     * 注意：这个方法不如 Series API 精准，建议优先使用 Series API
     */
    private findMarketsByList;
    /**
     * 获取缓存的市场 ID
     */
    getCachedMarkets(asset: AssetSymbol): {
        upMarketId?: string;
        downMarketId?: string;
    };
    /**
     * 清除缓存
     */
    clearCache(): void;
}
//# sourceMappingURL=market-finder.d.ts.map