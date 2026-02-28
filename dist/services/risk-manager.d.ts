/**
 * 风险管理服务
 * 管理风险限制、资金分配和仓位监控
 */
import { AssetSymbol, CapitalAllocation, RiskMetrics, Position } from '../types';
export declare class RiskManager {
    private positions;
    private capitalAllocations;
    constructor();
    /**
     * 检查是否可以为新仓位分配资金
     */
    canAllocate(asset: AssetSymbol, amount: number): boolean;
    /**
     * 为仓位分配资金
     */
    allocate(asset: AssetSymbol, amount: number): boolean;
    /**
     * 从仓位释放资金
     */
    release(asset: AssetSymbol, amount: number): void;
    /**
     * 添加仓位
     */
    addPosition(position: Position): void;
    /**
     * 移除仓位
     */
    removePosition(asset: AssetSymbol, marketType: 'UP' | 'DOWN'): Position | null;
    /**
     * 获取所有仓位
     */
    getPositions(): Position[];
    /**
     * 获取特定资产的仓位
     */
    getAssetPositions(asset: AssetSymbol): Position[];
    /**
     * 获取总风险敞口
     */
    getTotalExposure(): number;
    /**
     * 获取相关资产的风险敞口
     */
    getCorrelatedExposure(assets: AssetSymbol[]): number;
    /**
     * 获取风险指标
     */
    getRiskMetrics(): RiskMetrics;
    /**
     * 获取资产的资金分配
     */
    getAllocation(asset: AssetSymbol): CapitalAllocation | undefined;
    /**
     * 检查仓位是否应该平仓（止损）
     */
    shouldClosePosition(position: Position): boolean;
}
//# sourceMappingURL=risk-manager.d.ts.map