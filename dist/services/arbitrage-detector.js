"use strict";
/**
 * 套利检测服务
 * 通过对比现货价格和 Polymarket 价格检测套利机会
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArbitrageDetector = void 0;
const logger_1 = require("../utils/logger");
class ArbitrageDetector {
    /**
     * 根据现货价格变动计算预期概率
     */
    calculateExpectedProbability(currentPrice, priceHistory, volatilityFactor) {
        if (priceHistory.length < 15) {
            // 历史数据不足，假设 50/50
            return 0.5;
        }
        // 获取 15 分钟前的价格（假设每分钟一个价格点，根据需要调整）
        const price15MinAgo = priceHistory[priceHistory.length - 15] || currentPrice;
        // 计算价格变动百分比
        const priceChangePct = (currentPrice - price15MinAgo) / price15MinAgo;
        // 根据波动性调整
        const adjustedChange = priceChangePct * volatilityFactor;
        // 转换为概率（0-1 范围）
        // 基础概率为 0.5（50/50）
        // 价格上涨 → 更高的上涨概率
        let expectedUpProb = 0.5 + (adjustedChange * 2); // 缩放到合理范围
        // 限制在有效范围内（0.01 到 0.99）
        expectedUpProb = Math.max(0.01, Math.min(0.99, expectedUpProb));
        return expectedUpProb;
    }
    /**
     * 根据机会计算仓位规模
     */
    calculatePositionSize(_asset, profitPct, config, availableCapital) {
        // 基础仓位规模
        let size = config.maxPositionSize;
        // 根据利润百分比调整（利润越高 = 仓位越大）
        const profitMultiplier = Math.min(2, 1 + profitPct * 10); // 上限为 2 倍
        size = size * profitMultiplier;
        // 不超过可用资金
        size = Math.min(size, availableCapital);
        // 确保最小规模
        size = Math.max(10, size);
        return size;
    }
    /**
     * 检测套利机会
     */
    detect(asset, spotPriceData, upPriceData, downPriceData, priceHistory, config, availableCapital) {
        const opportunities = [];
        // 计算预期概率
        const expectedUpProb = this.calculateExpectedProbability(spotPriceData.spotPrice, priceHistory, config.volatilityFactor);
        const expectedDownProb = 1 - expectedUpProb;
        // 检查上涨市场机会
        if (upPriceData && upPriceData.price > 0) {
            const upDiff = expectedUpProb - upPriceData.price;
            if (upDiff > config.minProfitThreshold) {
                // 机会：买入上涨（Polymarket 价格低于预期）
                const profitPct = upDiff / upPriceData.price;
                const size = this.calculatePositionSize(asset, profitPct, config, availableCapital);
                opportunities.push({
                    asset,
                    marketType: 'UP',
                    side: 'BUY',
                    currentPrice: upPriceData.price,
                    expectedPrice: expectedUpProb,
                    profitPct,
                    size,
                    tokenId: upPriceData.marketId, // 这应该是 token ID，而不是 market ID
                    marketId: upPriceData.marketId,
                    timestamp: Date.now(),
                    confidence: Math.min(1, upDiff / config.minProfitThreshold),
                });
            }
            else if (-upDiff > config.minProfitThreshold) {
                // 机会：卖出上涨（如果我们有仓位）
                // 这需要先检查现有仓位
                // 目前我们专注于买入机会
            }
        }
        // 检查下跌市场机会
        if (downPriceData && downPriceData.price > 0) {
            const downDiff = expectedDownProb - downPriceData.price;
            if (downDiff > config.minProfitThreshold) {
                // 机会：买入下跌
                const profitPct = downDiff / downPriceData.price;
                const size = this.calculatePositionSize(asset, profitPct, config, availableCapital);
                opportunities.push({
                    asset,
                    marketType: 'DOWN',
                    side: 'BUY',
                    currentPrice: downPriceData.price,
                    expectedPrice: expectedDownProb,
                    profitPct,
                    size,
                    tokenId: downPriceData.marketId,
                    marketId: downPriceData.marketId,
                    timestamp: Date.now(),
                    confidence: Math.min(1, downDiff / config.minProfitThreshold),
                });
            }
        }
        if (opportunities.length > 0) {
            logger_1.logger.info(`为 ${asset} 检测到 ${opportunities.length} 个机会`);
        }
        return opportunities;
    }
    /**
     * 在执行前验证机会
     */
    validate(opportunity, config) {
        // 检查最小利润阈值
        if (opportunity.profitPct < config.minProfitThreshold) {
            return false;
        }
        // 检查置信度
        if (opportunity.confidence < 0.5) {
            return false;
        }
        // 检查规模限制
        if (opportunity.size > config.maxPositionSize) {
            return false;
        }
        // 检查价格是否有效
        if (opportunity.currentPrice <= 0 || opportunity.expectedPrice <= 0) {
            return false;
        }
        return true;
    }
}
exports.ArbitrageDetector = ArbitrageDetector;
//# sourceMappingURL=arbitrage-detector.js.map