/**
 * 配置管理
 */
import { AssetConfig, AssetSymbol } from '../types';
export interface Config {
    polymarket: {
        privateKey: string;
        rpcUrl: string;
        chainId: number;
    };
    trading: {
        totalCapital: number;
        minProfitThreshold: number;
        maxPositionSize: number;
        maxTotalExposure: number;
        checkInterval: number;
        assets: AssetSymbol[];
    };
    risk: {
        maxSingleAssetExposure: number;
        maxCorrelationRisk: number;
        enableStopLoss: boolean;
        stopLossPct: number;
    };
    database: {
        mongodbUri: string;
    };
    logging: {
        level: 'debug' | 'info' | 'warn' | 'error';
    };
    assets: Map<AssetSymbol, AssetConfig>;
}
export declare const config: Config;
//# sourceMappingURL=index.d.ts.map