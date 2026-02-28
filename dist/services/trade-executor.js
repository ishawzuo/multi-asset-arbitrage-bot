"use strict";
/**
 * 交易执行服务
 * 使用 CLOB 客户端在 Polymarket 上执行交易
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TradeExecutor = void 0;
const clob_client_1 = require("@polymarket/clob-client");
const ethers_1 = require("ethers");
const config_1 = require("../config");
const logger_1 = require("../utils/logger");
class TradeExecutor {
    constructor() {
        const wallet = new ethers_1.ethers.Wallet(config_1.config.polymarket.privateKey);
        this.clobClient = new clob_client_1.ClobClient('https://clob.polymarket.com', config_1.config.polymarket.chainId, wallet);
        logger_1.logger.info('交易执行器已初始化');
    }
    /**
     * 获取 CLOB 客户端（用于其他服务）
     */
    getClobClient() {
        return this.clobClient;
    }
    /**
     * 执行买单
     */
    async executeBuy(opportunity) {
        try {
            if (!opportunity.tokenId) {
                throw new Error('需要 Token ID');
            }
            logger_1.logger.info(`正在执行买单: ${opportunity.asset} ${opportunity.marketType} @ $${opportunity.currentPrice.toFixed(4)} (规模: $${opportunity.size.toFixed(2)})`);
            // 获取订单簿以确定最佳卖出价
            const orderbook = await this.clobClient.getOrderBook(opportunity.tokenId);
            if (!orderbook.asks || orderbook.asks.length === 0) {
                throw new Error('订单簿中没有卖出单');
            }
            // 使用最佳卖出价（或略高以确保成交）
            const bestAsk = orderbook.asks[0];
            const price = parseFloat(bestAsk.price);
            // 创建市价单
            const orderArgs = {
                side: clob_client_1.Side.BUY,
                tokenID: opportunity.tokenId,
                amount: opportunity.size, // USD 金额
                price: price,
            };
            const signedOrder = await this.clobClient.createMarketOrder(orderArgs);
            const response = await this.clobClient.postOrder(signedOrder, clob_client_1.OrderType.FOK);
            if (response.success) {
                logger_1.logger.info(`✅ 订单执行成功: ${response.orderID}`);
                return {
                    success: true,
                    orderId: response.orderID,
                    transactionHash: response.transactionHash,
                    filledSize: opportunity.size,
                    filledPrice: price,
                    timestamp: Date.now(),
                };
            }
            else {
                const errorMsg = typeof response === 'string' ? response : JSON.stringify(response);
                logger_1.logger.error(`❌ 订单执行失败: ${errorMsg}`);
                return {
                    success: false,
                    error: errorMsg,
                    timestamp: Date.now(),
                };
            }
        }
        catch (error) {
            logger_1.logger.error(`执行买单时出错: ${error.message}`);
            return {
                success: false,
                error: error.message,
                timestamp: Date.now(),
            };
        }
    }
    /**
     * 执行卖单（平仓）
     */
    async executeSell(position) {
        try {
            logger_1.logger.info(`正在执行卖单: ${position.asset} ${position.marketType} @ $${position.currentPrice.toFixed(4)} (规模: ${position.size.toFixed(4)} 代币)`);
            // 获取订单簿以确定最佳买入价
            const orderbook = await this.clobClient.getOrderBook(position.tokenId);
            if (!orderbook.bids || orderbook.bids.length === 0) {
                throw new Error('订单簿中没有买入单');
            }
            const bestBid = orderbook.bids[0];
            const price = parseFloat(bestBid.price);
            const usdValue = position.size * price;
            // 创建市价单
            const orderArgs = {
                side: clob_client_1.Side.SELL,
                tokenID: position.tokenId,
                amount: position.size, // 代币数量
                price: price,
            };
            const signedOrder = await this.clobClient.createMarketOrder(orderArgs);
            const response = await this.clobClient.postOrder(signedOrder, clob_client_1.OrderType.FOK);
            if (response.success) {
                logger_1.logger.info(`✅ 卖单执行成功: ${response.orderID}`);
                return {
                    success: true,
                    orderId: response.orderID,
                    transactionHash: response.transactionHash,
                    filledSize: usdValue,
                    filledPrice: price,
                    timestamp: Date.now(),
                };
            }
            else {
                const errorMsg = typeof response === 'string' ? response : JSON.stringify(response);
                logger_1.logger.error(`❌ 卖单执行失败: ${errorMsg}`);
                return {
                    success: false,
                    error: errorMsg,
                    timestamp: Date.now(),
                };
            }
        }
        catch (error) {
            logger_1.logger.error(`执行卖单时出错: ${error.message}`);
            return {
                success: false,
                error: error.message,
                timestamp: Date.now(),
            };
        }
    }
    /**
     * 获取当前余额
     */
    async getBalance() {
        try {
            // 这需要从钱包或 API 获取余额
            // 目前返回占位符
            // 生产环境中应实现实际的余额获取
            return 0;
        }
        catch (error) {
            logger_1.logger.error(`获取余额时出错: ${error.message}`);
            return 0;
        }
    }
}
exports.TradeExecutor = TradeExecutor;
//# sourceMappingURL=trade-executor.js.map