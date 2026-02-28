/**
 * 交易执行服务
 * 使用 CLOB 客户端在 Polymarket 上执行交易
 */

import { ClobClient, OrderType, Side } from '@polymarket/clob-client';
import { ethers } from 'ethers';
import { ArbitrageOpportunity, TradeResult, Position } from '../types';
import { config } from '../config';
import { logger } from '../utils/logger';

export class TradeExecutor {
  private clobClient: ClobClient;

  constructor() {
    const wallet = new ethers.Wallet(config.polymarket.privateKey);
    this.clobClient = new ClobClient(
      'https://clob.polymarket.com',
      config.polymarket.chainId,
      wallet
    );

    logger.info('交易执行器已初始化');
  }

  /**
   * 获取 CLOB 客户端（用于其他服务）
   */
  getClobClient(): ClobClient {
    return this.clobClient;
  }

  /**
   * 执行买单
   */
  async executeBuy(opportunity: ArbitrageOpportunity): Promise<TradeResult> {
    try {
      if (!opportunity.tokenId) {
        throw new Error('需要 Token ID');
      }

      logger.info(`正在执行买单: ${opportunity.asset} ${opportunity.marketType} @ $${opportunity.currentPrice.toFixed(4)} (规模: $${opportunity.size.toFixed(2)})`);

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
        side: Side.BUY,
        tokenID: opportunity.tokenId,
        amount: opportunity.size, // USD 金额
        price: price,
      };

      const signedOrder = await this.clobClient.createMarketOrder(orderArgs);
      const response = await this.clobClient.postOrder(signedOrder, OrderType.FOK);

      if (response.success) {
        logger.info(`✅ 订单执行成功: ${response.orderID}`);
        
        return {
          success: true,
          orderId: response.orderID,
          transactionHash: response.transactionHash,
          filledSize: opportunity.size,
          filledPrice: price,
          timestamp: Date.now(),
        };
      } else {
        const errorMsg = typeof response === 'string' ? response : JSON.stringify(response);
        logger.error(`❌ 订单执行失败: ${errorMsg}`);
        
        return {
          success: false,
          error: errorMsg,
          timestamp: Date.now(),
        };
      }
    } catch (error: any) {
      logger.error(`执行买单时出错: ${error.message}`);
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
  async executeSell(position: Position): Promise<TradeResult> {
    try {
      logger.info(`正在执行卖单: ${position.asset} ${position.marketType} @ $${position.currentPrice.toFixed(4)} (规模: ${position.size.toFixed(4)} 代币)`);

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
        side: Side.SELL,
        tokenID: position.tokenId,
        amount: position.size, // 代币数量
        price: price,
      };

      const signedOrder = await this.clobClient.createMarketOrder(orderArgs);
      const response = await this.clobClient.postOrder(signedOrder, OrderType.FOK);

      if (response.success) {
        logger.info(`✅ 卖单执行成功: ${response.orderID}`);
        
        return {
          success: true,
          orderId: response.orderID,
          transactionHash: response.transactionHash,
          filledSize: usdValue,
          filledPrice: price,
          timestamp: Date.now(),
        };
      } else {
        const errorMsg = typeof response === 'string' ? response : JSON.stringify(response);
        logger.error(`❌ 卖单执行失败: ${errorMsg}`);
        
        return {
          success: false,
          error: errorMsg,
          timestamp: Date.now(),
        };
      }
    } catch (error: any) {
      logger.error(`执行卖单时出错: ${error.message}`);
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
  async getBalance(): Promise<number> {
    try {
      // 这需要从钱包或 API 获取余额
      // 目前返回占位符
      // 生产环境中应实现实际的余额获取
      return 0;
    } catch (error: any) {
      logger.error(`获取余额时出错: ${error.message}`);
      return 0;
    }
  }
}
