"use strict";
/**
 * 风险管理服务
 * 管理风险限制、资金分配和仓位监控
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RiskManager = void 0;
const config_1 = require("../config");
const logger_1 = require("../utils/logger");
class RiskManager {
    constructor() {
        this.positions = new Map();
        this.capitalAllocations = new Map();
        // 初始化资金分配
        const assetCount = config_1.config.trading.assets.length;
        const allocationPerAsset = 1 / assetCount; // 默认平均分配
        for (const asset of config_1.config.trading.assets) {
            const assetConfig = config_1.config.assets.get(asset);
            if (assetConfig) {
                this.capitalAllocations.set(asset, {
                    asset,
                    allocated: config_1.config.trading.totalCapital * allocationPerAsset,
                    used: 0,
                    available: config_1.config.trading.totalCapital * allocationPerAsset,
                    percentage: allocationPerAsset,
                });
            }
        }
        logger_1.logger.info('风险管理器已初始化');
    }
    /**
     * 检查是否可以为新仓位分配资金
     */
    canAllocate(asset, amount) {
        const allocation = this.capitalAllocations.get(asset);
        if (!allocation) {
            logger_1.logger.warn(`未找到 ${asset} 的资金分配`);
            return false;
        }
        // 检查单资产风险敞口限制
        const newUsed = allocation.used + amount;
        const maxSingleExposure = config_1.config.trading.totalCapital * config_1.config.risk.maxSingleAssetExposure;
        if (newUsed > maxSingleExposure) {
            logger_1.logger.warn(`将超过 ${asset} 的单资产风险敞口限制`);
            return false;
        }
        // 检查总风险敞口限制
        const currentTotalExposure = this.getTotalExposure();
        const maxTotalExposure = config_1.config.trading.totalCapital * config_1.config.trading.maxTotalExposure;
        if (currentTotalExposure + amount > maxTotalExposure) {
            logger_1.logger.warn('将超过总风险敞口限制');
            return false;
        }
        // 检查相关性风险（BTC 和 ETH 高度相关）
        if (asset === 'BTC' || asset === 'ETH') {
            const correlatedExposure = this.getCorrelatedExposure(['BTC', 'ETH']);
            const maxCorrelated = config_1.config.trading.totalCapital * config_1.config.risk.maxCorrelationRisk;
            if (correlatedExposure + amount > maxCorrelated) {
                logger_1.logger.warn('将超过相关资产风险敞口限制');
                return false;
            }
        }
        return allocation.available >= amount;
    }
    /**
     * 为仓位分配资金
     */
    allocate(asset, amount) {
        if (!this.canAllocate(asset, amount)) {
            return false;
        }
        const allocation = this.capitalAllocations.get(asset);
        if (!allocation) {
            return false;
        }
        allocation.used += amount;
        allocation.available -= amount;
        logger_1.logger.debug(`为 ${asset} 分配了 $${amount.toFixed(2)} (已用: $${allocation.used.toFixed(2)}, 可用: $${allocation.available.toFixed(2)})`);
        return true;
    }
    /**
     * 从仓位释放资金
     */
    release(asset, amount) {
        const allocation = this.capitalAllocations.get(asset);
        if (!allocation) {
            logger_1.logger.warn(`未找到 ${asset} 的资金分配`);
            return;
        }
        allocation.used = Math.max(0, allocation.used - amount);
        allocation.available = Math.min(allocation.allocated, allocation.available + amount);
        logger_1.logger.debug(`为 ${asset} 释放了 $${amount.toFixed(2)} (已用: $${allocation.used.toFixed(2)}, 可用: $${allocation.available.toFixed(2)})`);
    }
    /**
     * 添加仓位
     */
    addPosition(position) {
        this.positions.set(`${position.asset}-${position.marketType}`, position);
        this.allocate(position.asset, position.entryValue);
    }
    /**
     * 移除仓位
     */
    removePosition(asset, marketType) {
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
    getPositions() {
        return Array.from(this.positions.values());
    }
    /**
     * 获取特定资产的仓位
     */
    getAssetPositions(asset) {
        return Array.from(this.positions.values()).filter(p => p.asset === asset);
    }
    /**
     * 获取总风险敞口
     */
    getTotalExposure() {
        return Array.from(this.positions.values()).reduce((sum, pos) => sum + pos.currentValue, 0);
    }
    /**
     * 获取相关资产的风险敞口
     */
    getCorrelatedExposure(assets) {
        return Array.from(this.positions.values())
            .filter(pos => assets.includes(pos.asset))
            .reduce((sum, pos) => sum + pos.currentValue, 0);
    }
    /**
     * 获取风险指标
     */
    getRiskMetrics() {
        const totalExposure = this.getTotalExposure();
        const assetExposures = new Map();
        for (const asset of config_1.config.trading.assets) {
            const positions = this.getAssetPositions(asset);
            const exposure = positions.reduce((sum, pos) => sum + pos.currentValue, 0);
            assetExposures.set(asset, exposure);
        }
        const correlatedExposure = this.getCorrelatedExposure(['BTC', 'ETH']);
        const totalPnL = Array.from(this.positions.values()).reduce((sum, pos) => sum + pos.profitLoss, 0);
        return {
            totalExposure,
            totalExposurePct: (totalExposure / config_1.config.trading.totalCapital) * 100,
            assetExposures,
            correlationRisk: (correlatedExposure / config_1.config.trading.totalCapital) * 100,
            openPositions: this.positions.size,
            totalPnL,
        };
    }
    /**
     * 获取资产的资金分配
     */
    getAllocation(asset) {
        return this.capitalAllocations.get(asset);
    }
    /**
     * 检查仓位是否应该平仓（止损）
     */
    shouldClosePosition(position) {
        if (!config_1.config.risk.enableStopLoss) {
            return false;
        }
        const lossPct = -position.profitLossPct; // 负值 = 亏损
        return lossPct >= config_1.config.risk.stopLossPct;
    }
}
exports.RiskManager = RiskManager;
//# sourceMappingURL=risk-manager.js.map