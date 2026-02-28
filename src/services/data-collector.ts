/**
 * 数据采集服务
 * 从交易所和 Polymarket 采集价格数据
 */

import * as ccxt from 'ccxt';
import { PriceData, PolymarketPriceData, AssetSymbol } from '../types';
import { logger } from '../utils/logger';

export class DataCollector {
  private exchanges: Map<string, ccxt.Exchange>;
  private priceHistory: Map<AssetSymbol, number[]> = new Map();
  private mockPrices: Map<AssetSymbol, number> = new Map(); // 模拟价格
  private mockMode: boolean = false; // 是否启用模拟模式

  constructor() {
    // 初始化交易所（默认使用 Binance，备选 Coinbase）
    this.exchanges = new Map<string, ccxt.Exchange>([
      ['binance', new ccxt.binance({ enableRateLimit: true })],
      ['coinbase', new ccxt.coinbase({ enableRateLimit: true })],
    ]);

    logger.info('数据采集器已初始化');
  }

  /**
   * 从交易所获取现货价格
   */
  async getSpotPrice(asset: AssetSymbol, symbol: string): Promise<PriceData> {
    try {
      let price: number;

      // 如果启用了模拟模式且有模拟价格，使用模拟价格
      if (this.mockMode && this.mockPrices.has(asset)) {
        price = this.mockPrices.get(asset)!;
        logger.debug(`使用模拟价格 ${asset}: $${price}`);
      } else {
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
      const history = this.priceHistory.get(asset)!;
      history.push(price);
      if (history.length > 100) {
        history.shift();
      }

      return {
        asset,
        spotPrice: price,
        timestamp: Date.now(),
      };
    } catch (error: any) {
      logger.error(`获取 ${asset} 现货价格时出错: ${error.message}`);
      throw error;
    }
  }

  /**
   * 获取 Polymarket 市场价格
   * 注意：marketId 应该是 tokenId（用于交易），而不是市场 ID
   */
  async getPolymarketPrice(tokenId: string, asset: AssetSymbol, marketType: 'UP' | 'DOWN', clobClient?: any): Promise<PolymarketPriceData | null> {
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
      } else if (bids.length > 0) {
        bidPrice = parseFloat(bids[0].price || '0');
        price = bidPrice;
      } else if (asks.length > 0) {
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
      logger.warn('未提供 CLOB 客户端，无法获取价格');
      return null;
    } catch (error: any) {
      logger.error(`获取 Polymarket 价格时出错 (${tokenId}): ${error.message}`);
      return null;
    }
  }

  /**
   * 获取资产的价格历史
   */
  getPriceHistory(asset: AssetSymbol): number[] {
    return this.priceHistory.get(asset) || [];
  }

  /**
   * 设置模拟价格（用于测试）
   * @param asset 资产符号
   * @param price 模拟价格
   */
  setMockPrice(asset: AssetSymbol, price: number): void {
    this.mockPrices.set(asset, price);
    this.mockMode = true;
    logger.info(`设置 ${asset} 模拟价格: $${price}`);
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
  async simulatePriceChange(
    asset: AssetSymbol,
    basePrice: number,
    changePct: number,
    periods: number = 15
  ): Promise<void> {
    // 获取当前历史价格
    const history = this.priceHistory.get(asset) || [];
    
    // 计算新价格（基于基准价格和变动百分比）
    const newPrice = basePrice * (1 + changePct);
    
    // 如果没有历史或历史不足，创建/补全历史数据
    if (history.length < periods) {
      // 创建历史数据：从基准价格（旧价格）平滑过渡到新价格
      const priceStep = (newPrice - basePrice) / periods;
      const newHistory: number[] = [];
      
      // 创建 periods 个历史价格点
      for (let i = 0; i < periods; i++) {
        const price = basePrice + priceStep * i;
        newHistory.push(price);
      }
      
      this.priceHistory.set(asset, newHistory);
    } else {
      // 有足够的历史数据，更新最后一个价格
      history[history.length - 1] = newPrice;
      this.priceHistory.set(asset, history);
    }

    // 设置新的模拟价格
    this.setMockPrice(asset, newPrice);
    
    logger.info(`模拟 ${asset} 价格变动: $${basePrice.toFixed(2)} -> $${newPrice.toFixed(2)} (${(changePct * 100).toFixed(2)}%)`);
  }

  /**
   * 启用或禁用模拟模式
   */
  setMockMode(enabled: boolean): void {
    this.mockMode = enabled;
    if (!enabled) {
      this.mockPrices.clear();
    }
    logger.info(`模拟模式: ${enabled ? '启用' : '禁用'}`);
  }

  /**
   * 清除模拟价格
   */
  clearMockPrice(asset?: AssetSymbol): void {
    if (asset) {
      this.mockPrices.delete(asset);
      logger.info(`清除 ${asset} 模拟价格`);
    } else {
      this.mockPrices.clear();
      logger.info('清除所有模拟价格');
    }
  }
}
