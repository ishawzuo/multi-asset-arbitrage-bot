"use strict";
/**
 * 数据采集服务
 * 从交易所和 Polymarket 采集价格数据
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataCollector = void 0;
const ccxt = __importStar(require("ccxt"));
const logger_1 = require("../utils/logger");
class DataCollector {
    constructor() {
        this.priceHistory = new Map();
        this.mockPrices = new Map(); // 模拟价格
        this.mockMode = false; // 是否启用模拟模式
        // 初始化交易所（默认使用 Binance，备选 Coinbase）
        this.exchanges = new Map([
            ['binance', new ccxt.binance({ enableRateLimit: true })],
            ['coinbase', new ccxt.coinbase({ enableRateLimit: true })],
        ]);
        logger_1.logger.info('数据采集器已初始化');
    }
    /**
     * 从交易所获取现货价格
     */
    async getSpotPrice(asset, symbol) {
        try {
            let price;
            // 如果启用了模拟模式且有模拟价格，使用模拟价格
            if (this.mockMode && this.mockPrices.has(asset)) {
                price = this.mockPrices.get(asset);
                logger_1.logger.debug(`使用模拟价格 ${asset}: $${price}`);
            }
            else {
                // 优先尝试 Binance
                let exchange = this.exchanges.get('binance');
                if (!exchange) {
                    exchange = this.exchanges.get('coinbase');
                }
                if (!exchange) {
                    throw new Error('没有可用的交易所');
                }
                const ticker = await exchange.fetchTicker(symbol);
                price = ticker.last || ticker.close || 0;
            }
            // 存储价格历史（保留最近 100 个价格）
            if (!this.priceHistory.has(asset)) {
                this.priceHistory.set(asset, []);
            }
            const history = this.priceHistory.get(asset);
            history.push(price);
            if (history.length > 100) {
                history.shift();
            }
            return {
                asset,
                spotPrice: price,
                timestamp: Date.now(),
            };
        }
        catch (error) {
            logger_1.logger.error(`获取 ${asset} 现货价格时出错: ${error.message}`);
            throw error;
        }
    }
    /**
     * 获取 Polymarket 市场价格
     * 注意：marketId 应该是 tokenId（用于交易），而不是市场 ID
     */
    async getPolymarketPrice(tokenId, asset, marketType, clobClient) {
        try {
            // 如果提供了 CLOB 客户端，使用它获取订单簿（推荐方式）
            if (clobClient) {
                const orderbook = await clobClient.getOrderBook(tokenId);
                // 从订单簿计算中间价
                const bids = orderbook.bids || [];
                const asks = orderbook.asks || [];
                let bidPrice = 0;
                let askPrice = 0;
                let price = 0;
                if (bids.length > 0 && asks.length > 0) {
                    bidPrice = parseFloat(bids[0].price || '0');
                    askPrice = parseFloat(asks[0].price || '0');
                    price = (bidPrice + askPrice) / 2;
                }
                else if (bids.length > 0) {
                    bidPrice = parseFloat(bids[0].price || '0');
                    price = bidPrice;
                }
                else if (asks.length > 0) {
                    askPrice = parseFloat(asks[0].price || '0');
                    price = askPrice;
                }
                return {
                    marketId: tokenId,
                    asset,
                    marketType,
                    price,
                    bidPrice,
                    askPrice,
                    timestamp: Date.now(),
                };
            }
            // 如果没有 CLOB 客户端，尝试使用 API（可能不工作）
            logger_1.logger.warn('未提供 CLOB 客户端，无法获取价格');
            return null;
        }
        catch (error) {
            logger_1.logger.error(`获取 Polymarket 价格时出错 (${tokenId}): ${error.message}`);
            return null;
        }
    }
    /**
     * 获取资产的价格历史
     */
    getPriceHistory(asset) {
        return this.priceHistory.get(asset) || [];
    }
    /**
     * 设置模拟价格（用于测试）
     * @param asset 资产符号
     * @param price 模拟价格
     */
    setMockPrice(asset, price) {
        this.mockPrices.set(asset, price);
        this.mockMode = true;
        logger_1.logger.info(`设置 ${asset} 模拟价格: $${price}`);
    }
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
    async simulatePriceChange(asset, basePrice, changePct, periods = 15) {
        // 获取当前历史价格
        const history = this.priceHistory.get(asset) || [];
        // 计算新价格（基于基准价格和变动百分比）
        const newPrice = basePrice * (1 + changePct);
        // 如果没有历史或历史不足，创建/补全历史数据
        if (history.length < periods) {
            // 创建历史数据：从基准价格（旧价格）平滑过渡到新价格
            const priceStep = (newPrice - basePrice) / periods;
            const newHistory = [];
            // 创建 periods 个历史价格点
            for (let i = 0; i < periods; i++) {
                const price = basePrice + priceStep * i;
                newHistory.push(price);
            }
            this.priceHistory.set(asset, newHistory);
        }
        else {
            // 有足够的历史数据，更新最后一个价格
            history[history.length - 1] = newPrice;
            this.priceHistory.set(asset, history);
        }
        // 设置新的模拟价格
        this.setMockPrice(asset, newPrice);
        logger_1.logger.info(`模拟 ${asset} 价格变动: $${basePrice.toFixed(2)} -> $${newPrice.toFixed(2)} (${(changePct * 100).toFixed(2)}%)`);
    }
    /**
     * 启用或禁用模拟模式
     */
    setMockMode(enabled) {
        this.mockMode = enabled;
        if (!enabled) {
            this.mockPrices.clear();
        }
        logger_1.logger.info(`模拟模式: ${enabled ? '启用' : '禁用'}`);
    }
    /**
     * 清除模拟价格
     */
    clearMockPrice(asset) {
        if (asset) {
            this.mockPrices.delete(asset);
            logger_1.logger.info(`清除 ${asset} 模拟价格`);
        }
        else {
            this.mockPrices.clear();
            logger_1.logger.info('清除所有模拟价格');
        }
    }
}
exports.DataCollector = DataCollector;
//# sourceMappingURL=data-collector.js.map