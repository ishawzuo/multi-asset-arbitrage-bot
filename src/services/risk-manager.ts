/**
 * 风险管理服务
 * 管理风险限制、资金分配和仓位监控
 */

import { AssetSymbol, CapitalAllocation, RiskMetrics, Position } from '../types';
import { config } from '../config';
import { logger } from '../utils/logger';

export class RiskManager {
  private positions: Map<string, Position> = new Map();
  private capitalAllocations: Map<AssetSymbol, CapitalAllocation> = new Map();

  constructor() {
    // 初始化资金分配
    const assetCount = config.trading.assets.length;
    const allocationPerAsset = 1 / assetCount; // 默认平均分配

    for (const asset of config.trading.assets) {
      const assetConfig = config.assets.get(asset);
      if (assetConfig) {
        this.capitalAllocations.set(asset, {
          asset,
          allocated: config.trading.totalCapital * allocationPerAsset,
          used: 0,
          available: config.trading.totalCapital * allocationPerAsset,
          percentage: allocationPerAsset,
        });
      }
    }

    logger.info('风险管理器已初始化');
  }

  /**
   * 检查是否可以为新仓位分配资金
   */
  canAllocate(asset: AssetSymbol, amount: number): boolean {
    const allocation = this.capitalAllocations.get(asset);
    if (!allocation) {
      logger.warn(`未找到 ${asset} 的资金分配`);
      return false;
    }

    // 检查单资产风险敞口限制
    const newUsed = allocation.used + amount;
    const maxSingleExposure = config.trading.totalCapital * config.risk.maxSingleAssetExposure;
    if (newUsed > maxSingleExposure) {
      logger.warn(`将超过 ${asset} 的单资产风险敞口限制`);
      return false;
    }

    // 检查总风险敞口限制
    const currentTotalExposure = this.getTotalExposure();
    const maxTotalExposure = config.trading.totalCapital * config.trading.maxTotalExposure;
    if (currentTotalExposure + amount > maxTotalExposure) {
      logger.warn('将超过总风险敞口限制');
      return false;
    }

    // 检查相关性风险（BTC 和 ETH 高度相关）
    if (asset === 'BTC' || asset === 'ETH') {
      const correlatedExposure = this.getCorrelatedExposure(['BTC', 'ETH']);
      const maxCorrelated = config.trading.totalCapital * config.risk.maxCorrelationRisk;
      if (correlatedExposure + amount > maxCorrelated) {
        logger.warn('将超过相关资产风险敞口限制');
        return false;
      }
    }

    return allocation.available >= amount;
  }

  /**
   * 为仓位分配资金
   */
  allocate(asset: AssetSymbol, amount: number): boolean {
    if (!this.canAllocate(asset, amount)) {
      return false;
    }

    const allocation = this.capitalAllocations.get(asset);
    if (!allocation) {
      return false;
    }

    allocation.used += amount;
    allocation.available -= amount;

    logger.debug(`为 ${asset} 分配了 $${amount.toFixed(2)} (已用: $${allocation.used.toFixed(2)}, 可用: $${allocation.available.toFixed(2)})`);
    
    return true;
  }

  /**
   * 从仓位释放资金
   */
  release(asset: AssetSymbol, amount: number): void {
    const allocation = this.capitalAllocations.get(asset);
    if (!allocation) {
      logger.warn(`未找到 ${asset} 的资金分配`);
      return;
    }

    allocation.used = Math.max(0, allocation.used - amount);
    allocation.available = Math.min(allocation.allocated, allocation.available + amount);

    logger.debug(`为 ${asset} 释放了 $${amount.toFixed(2)} (已用: $${allocation.used.toFixed(2)}, 可用: $${allocation.available.toFixed(2)})`);
  }

  /**
   * 添加仓位
   */
  addPosition(position: Position): void {
    this.positions.set(`${position.asset}-${position.marketType}`, position);
    this.allocate(position.asset, position.entryValue);
  }

  /**
   * 移除仓位
   */
  removePosition(asset: AssetSymbol, marketType: 'UP' | 'DOWN'): Position | null {
    const key = `${asset}-${marketType}`;
    const position = this.positions.get(key);
    
    if (position) {
      this.positions.delete(key);
      this.release(asset, position.entryValue);
    }
    
    return position || null;
  }

  /**
   * 获取所有仓位
   */
  getPositions(): Position[] {
    return Array.from(this.positions.values());
  }

  /**
   * 获取特定资产的仓位
   */
  getAssetPositions(asset: AssetSymbol): Position[] {
    return Array.from(this.positions.values()).filter(p => p.asset === asset);
  }

  /**
   * 获取总风险敞口
   */
  getTotalExposure(): number {
    return Array.from(this.positions.values()).reduce((sum, pos) => sum + pos.currentValue, 0);
  }

  /**
   * 获取相关资产的风险敞口
   */
  getCorrelatedExposure(assets: AssetSymbol[]): number {
    return Array.from(this.positions.values())
      .filter(pos => assets.includes(pos.asset))
      .reduce((sum, pos) => sum + pos.currentValue, 0);
  }

  /**
   * 获取风险指标
   */
  getRiskMetrics(): RiskMetrics {
    const totalExposure = this.getTotalExposure();
    const assetExposures = new Map<AssetSymbol, number>();

    for (const asset of config.trading.assets) {
      const positions = this.getAssetPositions(asset);
      const exposure = positions.reduce((sum, pos) => sum + pos.currentValue, 0);
      assetExposures.set(asset, exposure);
    }

    const correlatedExposure = this.getCorrelatedExposure(['BTC', 'ETH']);
    const totalPnL = Array.from(this.positions.values()).reduce((sum, pos) => sum + pos.profitLoss, 0);

    return {
      totalExposure,
      totalExposurePct: (totalExposure / config.trading.totalCapital) * 100,
      assetExposures,
      correlationRisk: (correlatedExposure / config.trading.totalCapital) * 100,
      openPositions: this.positions.size,
      totalPnL,
    };
  }

  /**
   * 获取资产的资金分配
   */
  getAllocation(asset: AssetSymbol): CapitalAllocation | undefined {
    return this.capitalAllocations.get(asset);
  }

  /**
   * 检查仓位是否应该平仓（止损）
   */
  shouldClosePosition(position: Position): boolean {
    if (!config.risk.enableStopLoss) {
      return false;
    }

    const lossPct = -position.profitLossPct; // 负值 = 亏损
    return lossPct >= config.risk.stopLossPct;
  }
}
