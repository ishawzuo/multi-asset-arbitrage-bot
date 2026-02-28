/**
 * 配置管理
 */

import dotenv from 'dotenv';
import { AssetConfig, AssetSymbol } from '../types';

dotenv.config();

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
    checkInterval: number; // 毫秒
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

// 默认资产配置
const defaultAssetConfigs: Record<AssetSymbol, Partial<AssetConfig>> = {
  BTC: {
    symbol: 'BTC',
    spotSymbol: 'BTC/USDT',
    minProfitThreshold: 0.015, // 1.5%
    maxPositionSize: 1000,
    volatilityFactor: 1.0,
    enabled: true,
  },
  ETH: {
    symbol: 'ETH',
    spotSymbol: 'ETH/USDT',
    minProfitThreshold: 0.015, // 1.5%
    maxPositionSize: 1000,
    volatilityFactor: 1.1,
    enabled: true,
  },
  SOL: {
    symbol: 'SOL',
    spotSymbol: 'SOL/USDT',
    minProfitThreshold: 0.02, // 2.0%（波动性更高）
    maxPositionSize: 800,
    volatilityFactor: 1.3,
    enabled: true,
  },
  BNB: {
    symbol: 'BNB',
    spotSymbol: 'BNB/USDT',
    minProfitThreshold: 0.015,
    maxPositionSize: 600,
    volatilityFactor: 1.0,
    enabled: false, // 默认禁用
  },
  AVAX: {
    symbol: 'AVAX',
    spotSymbol: 'AVAX/USDT',
    minProfitThreshold: 0.02,
    maxPositionSize: 600,
    volatilityFactor: 1.2,
    enabled: false,
  },
  MATIC: {
    symbol: 'MATIC',
    spotSymbol: 'MATIC/USDT',
    minProfitThreshold: 0.015,
    maxPositionSize: 600,
    volatilityFactor: 1.0,
    enabled: false,
  },
};

function loadConfig(): Config {
  const assetsStr = process.env.ASSETS || 'BTC,ETH';
  const enabledAssets = assetsStr.split(',').map((s) => s.trim().toUpperCase() as AssetSymbol);

  const assets = new Map<AssetSymbol, AssetConfig>();
  
  for (const assetSymbol of enabledAssets) {
    const defaultConfig = defaultAssetConfigs[assetSymbol];
    if (!defaultConfig) {
      console.warn(`未知资产: ${assetSymbol}，跳过...`);
      continue;
    }
    
    assets.set(assetSymbol, {
      ...defaultConfig,
      symbol: assetSymbol,
      spotSymbol: defaultConfig.spotSymbol || `${assetSymbol}/USDT`,
      minProfitThreshold: parseFloat(process.env[`${assetSymbol}_MIN_PROFIT`] || String(defaultConfig.minProfitThreshold || 0.015)),
      maxPositionSize: parseFloat(process.env[`${assetSymbol}_MAX_SIZE`] || String(defaultConfig.maxPositionSize || 1000)),
      volatilityFactor: parseFloat(process.env[`${assetSymbol}_VOLATILITY`] || String(defaultConfig.volatilityFactor || 1.0)),
      enabled: defaultConfig.enabled ?? true,
    } as AssetConfig);
  }

  return {
    polymarket: {
      privateKey: process.env.POLYMARKET_PRIVATE_KEY || '',
      rpcUrl: process.env.POLYMARKET_RPC_URL || 'https://polygon-rpc.com',
      chainId: parseInt(process.env.POLYMARKET_CHAIN_ID || '137', 10),
    },
    trading: {
      totalCapital: parseFloat(process.env.TOTAL_CAPITAL || '10000'),
      minProfitThreshold: parseFloat(process.env.MIN_PROFIT_THRESHOLD || '0.015'),
      maxPositionSize: parseFloat(process.env.MAX_POSITION_SIZE || '1000'),
      maxTotalExposure: parseFloat(process.env.MAX_TOTAL_EXPOSURE || '0.8'),
      checkInterval: parseInt(process.env.CHECK_INTERVAL || '100', 10),
      assets: enabledAssets,
    },
    risk: {
      maxSingleAssetExposure: parseFloat(process.env.MAX_SINGLE_ASSET_EXPOSURE || '0.4'),
      maxCorrelationRisk: parseFloat(process.env.MAX_CORRELATION_RISK || '0.6'),
      enableStopLoss: process.env.ENABLE_STOP_LOSS !== 'false',
      stopLossPct: parseFloat(process.env.STOP_LOSS_PCT || '0.05'),
    },
    database: {
      mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/arbitrage_bot',
    },
    logging: {
      level: (process.env.LOG_LEVEL || 'info') as 'debug' | 'info' | 'warn' | 'error',
    },
    assets,
  };
}

export const config = loadConfig();

// 验证必需配置
if (!config.polymarket.privateKey) {
  throw new Error('POLYMARKET_PRIVATE_KEY 是必需的');
}

if (config.trading.assets.length === 0) {
  throw new Error('必须启用至少一种资产');
}

console.log(`✅ 配置加载成功: ${config.trading.assets.length} 种资产已启用`);
