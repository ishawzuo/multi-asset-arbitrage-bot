"use strict";
/**
 * 多币种套利交易机器人
 * 主程序入口
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ArbitrageBot = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const data_collector_1 = require("./services/data-collector");
const arbitrage_detector_1 = require("./services/arbitrage-detector");
const trade_executor_1 = require("./services/trade-executor");
const risk_manager_1 = require("./services/risk-manager");
const market_finder_1 = require("./services/market-finder");
const config_1 = require("./config");
const logger_1 = require("./utils/logger");
class ArbitrageBot {
    constructor() {
        this.isRunning = false;
        this.isInitialized = false;
        this.dataCollector = new data_collector_1.DataCollector();
        this.arbitrageDetector = new arbitrage_detector_1.ArbitrageDetector();
        this.tradeExecutor = new trade_executor_1.TradeExecutor();
        this.riskManager = new risk_manager_1.RiskManager();
        this.marketFinder = new market_finder_1.MarketFinder();
    }
    /**
     * 初始化机器人（连接数据库、查找市场等）
     */
    async initialize() {
        if (this.isInitialized) {
            logger_1.logger.debug('机器人已经初始化，跳过重复初始化');
            return;
        }
        logger_1.logger.info('🚀 正在初始化多币种套利交易机器人...');
        // 连接 MongoDB
        try {
            await mongoose_1.default.connect(config_1.config.database.mongodbUri);
            logger_1.logger.info('✅ 已连接到 MongoDB');
        }
        catch (error) {
            logger_1.logger.error(`❌ MongoDB 连接失败: ${error.message}`);
            throw error;
        }
        // 为所有资产查找市场
        logger_1.logger.info('🔍 正在查找 Polymarket 市场...');
        console.log('\n' + '='.repeat(60));
        console.log('📊 市场查找结果');
        console.log('='.repeat(60));
        for (const asset of config_1.config.trading.assets) {
            const assetConfig = config_1.config.assets.get(asset);
            if (assetConfig && assetConfig.enabled) {
                const markets = await this.marketFinder.findMarkets(asset);
                if (markets.upMarketId) {
                    assetConfig.upMarketId = markets.upMarketId;
                }
                if (markets.downMarketId) {
                    assetConfig.downMarketId = markets.downMarketId;
                }
                if (!markets.upMarketId && !markets.downMarketId) {
                    logger_1.logger.warn(`⚠️ 未找到 ${asset} 的市场，将被跳过`);
                    console.log(`❌ ${asset}: 未找到市场\n`);
                }
            }
        }
        console.log('='.repeat(60) + '\n');
        this.isInitialized = true;
        logger_1.logger.info('✅ 初始化完成');
    }
    /**
     * 监控单个资产的套利机会
     */
    async monitorAsset(asset) {
        try {
            const assetConfig = config_1.config.assets.get(asset);
            if (!assetConfig || !assetConfig.enabled) {
                return;
            }
            // 如果未找到市场，跳过
            if (!assetConfig.upMarketId && !assetConfig.downMarketId) {
                return;
            }
            // 获取现货价格
            const spotPriceData = await this.dataCollector.getSpotPrice(asset, assetConfig.spotSymbol);
            // 获取 Polymarket 价格
            let upPriceData = null;
            let downPriceData = null;
            if (assetConfig.upMarketId) {
                // 使用 token ID 获取价格（需要通过 CLOB 客户端）
                const upPrice = await this.dataCollector.getPolymarketPrice(assetConfig.upMarketId, asset, 'UP', this.tradeExecutor.getClobClient());
                upPriceData = upPrice;
            }
            if (assetConfig.downMarketId) {
                const downPrice = await this.dataCollector.getPolymarketPrice(assetConfig.downMarketId, asset, 'DOWN', this.tradeExecutor.getClobClient());
                downPriceData = downPrice;
            }
            // 获取价格历史
            const priceHistory = this.dataCollector.getPriceHistory(asset);
            // 获取可用资金
            const allocation = this.riskManager.getAllocation(asset);
            const availableCapital = allocation?.available || 0;
            // 检测套利机会
            const opportunities = this.arbitrageDetector.detect(asset, spotPriceData, upPriceData, downPriceData, priceHistory, assetConfig, availableCapital);
            // 处理机会
            for (const opportunity of opportunities) {
                // 验证机会
                if (!this.arbitrageDetector.validate(opportunity, assetConfig)) {
                    continue;
                }
                // 检查风险限制
                if (!this.riskManager.canAllocate(asset, opportunity.size)) {
                    logger_1.logger.debug(`风险限制阻止了 ${asset} 的交易（规模: $${opportunity.size.toFixed(2)}）`);
                    continue;
                }
                // 执行交易
                await this.executeOpportunity(opportunity);
            }
            // 检查现有仓位的退出机会
            await this.checkPositions(asset);
        }
        catch (error) {
            logger_1.logger.error(`监控 ${asset} 时出错: ${error.message}`);
        }
    }
    /**
     * 执行套利机会
     */
    async executeOpportunity(opportunity) {
        try {
            logger_1.logger.info(`💡 检测到套利机会: ${opportunity.asset} ${opportunity.marketType} - 利润: ${(opportunity.profitPct * 100).toFixed(2)}%`);
            // 分配资金
            if (!this.riskManager.allocate(opportunity.asset, opportunity.size)) {
                logger_1.logger.warn(`为 ${opportunity.asset} 分配资金失败`);
                return;
            }
            // 执行买单
            const result = await this.tradeExecutor.executeBuy(opportunity);
            if (result.success && result.filledPrice && result.filledSize) {
                // 创建仓位记录
                const position = {
                    asset: opportunity.asset,
                    marketType: opportunity.marketType,
                    tokenId: opportunity.tokenId || '',
                    marketId: opportunity.marketId, // 保存 marketId 用于价格查询
                    size: result.filledSize / result.filledPrice, // 代币数量
                    entryPrice: result.filledPrice,
                    currentPrice: result.filledPrice,
                    entryValue: result.filledSize,
                    currentValue: result.filledSize,
                    profitLoss: 0,
                    profitLossPct: 0,
                    timestamp: Date.now(),
                    status: 'OPEN',
                };
                this.riskManager.addPosition(position);
                logger_1.logger.info(`✅ 仓位已开启: ${opportunity.asset} ${opportunity.marketType} @ $${result.filledPrice.toFixed(4)}`);
            }
            else {
                // 失败时释放已分配的资金
                this.riskManager.release(opportunity.asset, opportunity.size);
                logger_1.logger.error(`❌ 交易执行失败: ${result.error}`);
            }
        }
        catch (error) {
            logger_1.logger.error(`执行机会时出错: ${error.message}`);
            this.riskManager.release(opportunity.asset, opportunity.size);
        }
    }
    /**
     * 检查现有仓位的退出机会
     */
    async checkPositions(asset) {
        const positions = this.riskManager.getAssetPositions(asset);
        for (const position of positions) {
            try {
                // 更新当前价格
                const priceData = await this.dataCollector.getPolymarketPrice(position.tokenId, asset, position.marketType, this.tradeExecutor.getClobClient());
                if (priceData) {
                    position.currentPrice = priceData.price;
                    position.currentValue = position.size * priceData.price;
                    position.profitLoss = position.currentValue - position.entryValue;
                    position.profitLossPct = (position.profitLoss / position.entryValue) * 100;
                }
                // 检查止损
                if (this.riskManager.shouldClosePosition(position)) {
                    logger_1.logger.warn(`🛑 止损触发 ${asset} ${position.marketType}: ${(position.profitLossPct * 100).toFixed(2)}%`);
                    await this.closePosition(position);
                    continue;
                }
                // 检查止盈（如果利润 > 预期则平仓）
                // 为简化，如果利润 > 5% 则平仓
                if (position.profitLossPct > 5) {
                    logger_1.logger.info(`💰 止盈 ${asset} ${position.marketType}: ${(position.profitLossPct * 100).toFixed(2)}%`);
                    await this.closePosition(position);
                }
            }
            catch (error) {
                logger_1.logger.error(`检查仓位时出错: ${error.message}`);
            }
        }
    }
    /**
     * 平仓
     */
    async closePosition(position) {
        try {
            const result = await this.tradeExecutor.executeSell(position);
            if (result.success) {
                this.riskManager.removePosition(position.asset, position.marketType);
                logger_1.logger.info(`✅ 仓位已平仓: ${position.asset} ${position.marketType} - 盈亏: $${position.profitLoss.toFixed(2)} (${(position.profitLossPct * 100).toFixed(2)}%)`);
            }
            else {
                logger_1.logger.error(`❌ 平仓失败: ${result.error}`);
            }
        }
        catch (error) {
            logger_1.logger.error(`平仓时出错: ${error.message}`);
        }
    }
    /**
     * 开始监控所有资产
     */
    async start() {
        if (this.isRunning) {
            logger_1.logger.warn('机器人已在运行中');
            return;
        }
        // 如果尚未初始化，先初始化
        if (!this.isInitialized) {
            await this.initialize();
        }
        this.isRunning = true;
        logger_1.logger.info(`✅ 机器人已启动 - 正在监控 ${config_1.config.trading.assets.length} 种资产`);
        logger_1.logger.info(`📊 总资金: $${config_1.config.trading.totalCapital.toFixed(2)}`);
        logger_1.logger.info(`⏱️  检查间隔: ${config_1.config.trading.checkInterval}ms`);
        // 启动监控循环
        const monitorLoop = async () => {
            if (!this.isRunning) {
                return;
            }
            try {
                // 并发监控所有资产
                await Promise.all(config_1.config.trading.assets.map(asset => this.monitorAsset(asset)));
                // 定期记录风险指标
                const metrics = this.riskManager.getRiskMetrics();
                logger_1.logger.debug(`风险指标: 总风险敞口: ${metrics.totalExposurePct.toFixed(1)}%, 开放仓位: ${metrics.openPositions}, 总盈亏: $${metrics.totalPnL.toFixed(2)}`);
            }
            catch (error) {
                logger_1.logger.error(`监控循环中出错: ${error.message}`);
            }
            // 安排下一次迭代
            if (this.isRunning) {
                this.monitoringInterval = setTimeout(monitorLoop, config_1.config.trading.checkInterval);
            }
        };
        // 启动循环
        monitorLoop();
    }
    /**
     * 获取数据采集器实例（用于测试/模拟）
     */
    getDataCollector() {
        return this.dataCollector;
    }
    /**
     * 模拟价格变动（用于测试套利流程）
     * @param asset 资产符号
     * @param basePrice 基准价格（15个周期前的价格）
     * @param changePct 价格变动百分比（例如：0.05 = 上涨5%，-0.03 = 下跌3%）
     */
    async simulatePriceChange(asset, basePrice, changePct) {
        await this.dataCollector.simulatePriceChange(asset, basePrice, changePct);
    }
    /**
     * 启用/禁用模拟模式
     */
    setMockMode(enabled) {
        this.dataCollector.setMockMode(enabled);
    }
    /**
     * 停止机器人
     */
    async stop() {
        logger_1.logger.info('正在停止机器人...');
        this.isRunning = false;
        if (this.monitoringInterval) {
            clearTimeout(this.monitoringInterval);
        }
        // 平掉所有仓位（可选 - 您可能希望保持仓位开放）
        // const positions = this.riskManager.getPositions();
        // for (const position of positions) {
        //   await this.closePosition(position);
        // }
        await mongoose_1.default.disconnect();
        logger_1.logger.info('✅ 机器人已停止');
    }
}
exports.ArbitrageBot = ArbitrageBot;
// 只有在直接运行此文件时才启动机器人（而不是被导入时）
// 检查是否是通过 ts-node 或 node 直接运行此文件
const isMainModule = require.main === module || process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js');
if (isMainModule) {
    // 处理优雅关闭
    const bot = new ArbitrageBot();
    process.on('SIGINT', async () => {
        await bot.stop();
        process.exit(0);
    });
    process.on('SIGTERM', async () => {
        await bot.stop();
        process.exit(0);
    });
    // 启动机器人
    bot.start().catch((error) => {
        logger_1.logger.error(`启动机器人失败: ${error.message}`);
        process.exit(1);
    });
}
//# sourceMappingURL=index.js.map