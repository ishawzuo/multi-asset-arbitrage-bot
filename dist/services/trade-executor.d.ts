/**
 * 交易执行服务
 * 使用 CLOB 客户端在 Polymarket 上执行交易
 */
import { ClobClient } from '@polymarket/clob-client';
import { ArbitrageOpportunity, TradeResult, Position } from '../types';
export declare class TradeExecutor {
    private clobClient;
    constructor();
    /**
     * 获取 CLOB 客户端（用于其他服务）
     */
    getClobClient(): ClobClient;
    /**
     * 执行买单
     */
    executeBuy(opportunity: ArbitrageOpportunity): Promise<TradeResult>;
    /**
     * 执行卖单（平仓）
     */
    executeSell(position: Position): Promise<TradeResult>;
    /**
     * 获取当前余额
     */
    getBalance(): Promise<number>;
}
//# sourceMappingURL=trade-executor.d.ts.map