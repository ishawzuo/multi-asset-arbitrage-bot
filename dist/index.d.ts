/**
 * 多币种套利交易机器人
 * 主程序入口
 */
import { DataCollector } from './services/data-collector';
import { AssetSymbol, ArbitrageOpportunity, Position } from './types';
export declare class ArbitrageBot {
    private dataCollector;
    private arbitrageDetector;
    private tradeExecutor;
    private riskManager;
    private marketFinder;
    private isRunning;
    private isInitialized;
    private monitoringInterval?;
    constructor();
    /**
     * 初始化机器人（连接数据库、查找市场等）
     */
    initialize(): Promise<void>;
    /**
     * 监控单个资产的套利机会
     */
    monitorAsset(asset: AssetSymbol): Promise<void>;
    /**
     * 执行套利机会
     */
    executeOpportunity(opportunity: ArbitrageOpportunity): Promise<void>;
    /**
     * 检查现有仓位的退出机会
     */
    checkPositions(asset: AssetSymbol): Promise<void>;
    /**
     * 平仓
     */
    closePosition(position: Position): Promise<void>;
    /**
     * 开始监控所有资产
     */
    start(): Promise<void>;
    /**
     * 获取数据采集器实例（用于测试/模拟）
     */
    getDataCollector(): DataCollector;
    /**
     * 模拟价格变动（用于测试套利流程）
     * @param asset 资产符号
     * @param basePrice 基准价格（15个周期前的价格）
     * @param changePct 价格变动百分比（例如：0.05 = 上涨5%，-0.03 = 下跌3%）
     */
    simulatePriceChange(asset: AssetSymbol, basePrice: number, changePct: number): Promise<void>;
    /**
     * 启用/禁用模拟模式
     */
    setMockMode(enabled: boolean): void;
    /**
     * 停止机器人
     */
    stop(): Promise<void>;
}
//# sourceMappingURL=index.d.ts.map