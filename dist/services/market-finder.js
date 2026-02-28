"use strict";
/**
 * 市场发现服务
 * 使用 Polymarket Series API 查找并缓存资产的交易量最大的活跃市场
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MarketFinder = void 0;
const axios_1 = __importDefault(require("axios"));
const logger_1 = require("../utils/logger");
// 系列 ID 映射（用于通过 Series API 查找市场）
const seriesIdMap = {
    BTC: 41,
    ETH: 40,
    SOL: 10086,
    BNB: 0, // 暂未配置
    AVAX: 0,
    MATIC: 0,
};
// Ticker 前缀映射（用于匹配系列中的市场）
const tickerPrefixMap = {
    BTC: 'bitcoin-up-or-down-on',
    ETH: 'ethereum-up-or-down-on',
    SOL: 'solana-up-or-down-on',
    BNB: 'binance-coin-up-or-down-on',
    AVAX: 'avalanche-up-or-down-on',
    MATIC: 'polygon-up-or-down-on',
};
class MarketFinder {
    constructor() {
        this.marketCache = new Map();
        this.gammaApiUrl = 'https://gamma-api.polymarket.com';
        this.cacheTimeout = 3600000; // 1 小时缓存
    }
    /**
     * 通过 Series API 查找交易量最大的活跃市场
     * 这是推荐的方法，因为更精准且能自动找到流动性最好的市场
     */
    async findMarketsBySeries(asset) {
        const seriesId = seriesIdMap[asset];
        const tickerPrefix = tickerPrefixMap[asset];
        if (!seriesId || seriesId === 0) {
            logger_1.logger.debug(`${asset} 没有配置系列 ID，跳过系列查找`);
            return {};
        }
        if (!tickerPrefix) {
            logger_1.logger.debug(`${asset} 没有配置 ticker 前缀，跳过系列查找`);
            return {};
        }
        try {
            logger_1.logger.info(`正在通过系列 API 查找 ${asset} 的市场 (Series ID: ${seriesId})...`);
            // 1. 获取系列数据
            const seriesResponse = await axios_1.default.get(`${this.gammaApiUrl}/series/${seriesId}`, {
                timeout: 15000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                },
            });
            const seriesData = seriesResponse.data;
            const events = seriesData.events || [];
            logger_1.logger.info(`从系列获取到 ${events.length} 个事件`);
            // 2. 筛选符合条件的活跃市场：active: true, closed: false, ticker 以 prefix 开头
            const activeMarkets = events.filter((event) => {
                return (event.active === true &&
                    event.closed === false &&
                    event.ticker &&
                    event.ticker.startsWith(tickerPrefix));
            });
            if (activeMarkets.length === 0) {
                logger_1.logger.warn(`系列中没有找到 ${asset} 的活跃市场`);
                return {};
            }
            // 3. 按交易量排序，选择交易量最大的市场
            activeMarkets.sort((a, b) => {
                const volA = a.volume || 0;
                const volB = b.volume || 0;
                return volB - volA;
            });
            const bestMarket = activeMarkets[0];
            const slug = bestMarket.slug;
            logger_1.logger.info(`找到最佳市场: ${bestMarket.title || bestMarket.ticker} (交易量: ${bestMarket.volume || 0}, 流动性: ${bestMarket.liquidity || 0})`);
            // 4. 通过 slug 获取事件详细信息（包含 token IDs）
            try {
                const eventResponse = await axios_1.default.get(`${this.gammaApiUrl}/events/slug/${slug}`, {
                    timeout: 15000,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    },
                });
                const eventData = eventResponse.data;
                // 5. 从 markets[0] 中提取 CLOB Token IDs
                if (eventData.markets && eventData.markets.length > 0) {
                    const market = eventData.markets[0];
                    // 解析 outcomes 和 token IDs
                    let outcomes = [];
                    let tokenIds = [];
                    if (market.outcomes) {
                        try {
                            outcomes = JSON.parse(market.outcomes);
                        }
                        catch (e) {
                            logger_1.logger.warn(`解析 outcomes 失败: ${e}`);
                        }
                    }
                    if (market.clobTokenIds) {
                        try {
                            tokenIds = JSON.parse(market.clobTokenIds);
                        }
                        catch (e) {
                            logger_1.logger.warn(`解析 token IDs 失败: ${e}`);
                        }
                    }
                    // 6. 匹配 UP 和 DOWN 的 token IDs
                    let upTokenId;
                    let downTokenId;
                    for (let i = 0; i < outcomes.length && i < tokenIds.length; i++) {
                        const outcome = outcomes[i].toLowerCase();
                        const tokenId = tokenIds[i];
                        if (outcome.includes('up') || outcome === 'yes') {
                            upTokenId = tokenId;
                        }
                        else if (outcome.includes('down') || outcome === 'no') {
                            downTokenId = tokenId;
                        }
                    }
                    // 如果没有明确匹配，使用位置判断（通常第一个是 UP，第二个是 DOWN）
                    if (!upTokenId && !downTokenId && tokenIds.length >= 2) {
                        upTokenId = tokenIds[0];
                        downTokenId = tokenIds[1];
                        logger_1.logger.debug(`使用位置判断：第一个为 UP，第二个为 DOWN`);
                    }
                    if (upTokenId || downTokenId) {
                        const marketUrl = `https://polymarket.com/event/${slug}`;
                        logger_1.logger.info(`✅ 通过系列找到 ${asset} 的市场: UP=${upTokenId ? '找到' : 'N/A'}, DOWN=${downTokenId ? '找到' : 'N/A'}, Slug=${slug}`);
                        logger_1.logger.info(`📍 市场地址: ${marketUrl}`);
                        console.log(`\n🔗 ${asset} 市场地址: ${marketUrl}\n`);
                        return {
                            upMarketId: upTokenId,
                            downMarketId: downTokenId,
                            slug: slug,
                        };
                    }
                    else {
                        logger_1.logger.warn(`未找到 token IDs`);
                    }
                }
                else {
                    logger_1.logger.warn(`事件数据中没有 markets 字段`);
                }
            }
            catch (eventError) {
                logger_1.logger.warn(`获取事件详情失败: ${eventError.message}`);
            }
            return {};
        }
        catch (error) {
            logger_1.logger.debug(`通过系列查找失败: ${error.message}`);
            return {};
        }
    }
    /**
     * 查找资产的市场 ID（Token IDs）
     * 优先使用 Series API 方法，如果失败则回退到通用市场列表方法
     */
    async findMarkets(asset) {
        // 首先检查缓存
        const cached = this.marketCache.get(asset);
        if (cached && Date.now() - cached.lastUpdated < this.cacheTimeout) {
            logger_1.logger.debug(`使用缓存的市场数据: ${asset}`);
            return {
                upMarketId: cached.upMarketId,
                downMarketId: cached.downMarketId,
            };
        }
        try {
            logger_1.logger.info(`正在查找 ${asset} 的市场...`);
            // 优先尝试通过系列 API 查找（推荐方法）
            const seriesResult = await this.findMarketsBySeries(asset);
            if (seriesResult.upMarketId || seriesResult.downMarketId) {
                // 更新缓存
                this.marketCache.set(asset, {
                    upMarketId: seriesResult.upMarketId,
                    downMarketId: seriesResult.downMarketId,
                    slug: seriesResult.slug,
                    lastUpdated: Date.now(),
                });
                return {
                    upMarketId: seriesResult.upMarketId,
                    downMarketId: seriesResult.downMarketId,
                };
            }
            // 如果系列 API 失败，回退到通用市场列表方法（向后兼容）
            logger_1.logger.info(`系列查找未成功，尝试通过市场列表查找 ${asset} 的市场...`);
            return await this.findMarketsByList(asset);
        }
        catch (error) {
            logger_1.logger.error(`查找 ${asset} 市场时出错: ${error.message}`);
            return {};
        }
    }
    /**
     * 通过市场列表查找市场（备用方法，向后兼容）
     * 注意：这个方法不如 Series API 精准，建议优先使用 Series API
     */
    async findMarketsByList(asset) {
        try {
            const response = await axios_1.default.get(`${this.gammaApiUrl}/markets`, {
                params: {
                    limit: 500,
                },
                timeout: 15000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                },
            });
            const markets = response.data || [];
            const assetLower = asset.toLowerCase();
            logger_1.logger.info(`从市场列表获取到 ${markets.length} 个市场，正在搜索 ${asset} 的市场...`);
            // 资产名称映射
            const assetNameMap = {
                BTC: ['bitcoin', 'btc'],
                ETH: ['ethereum', 'eth'],
                SOL: ['solana', 'sol'],
                BNB: ['binance coin', 'bnb', 'binance'],
                AVAX: ['avalanche', 'avax'],
                MATIC: ['polygon', 'matic', 'polygon matic'],
            };
            const assetNames = assetNameMap[asset] || [assetLower];
            let upTokenId;
            let downTokenId;
            let foundSlug; // 保存找到的市场的 slug
            for (const market of markets) {
                const question = (market.question || market.title || '').toLowerCase();
                const slug = (market.slug || '').toLowerCase();
                const fullText = `${question} ${slug}`.toLowerCase();
                // 检查是否包含资产名称
                const isAsset = assetNames.some((name) => fullText.includes(name.toLowerCase()));
                if (!isAsset) {
                    continue;
                }
                // 查找 "Up or Down" 格式的市场
                const isUpOrDownFormat = /up\s+or\s+down/i.test(question) || /up\s*\/\s*down/i.test(question) || slug.includes('up-or-down');
                if (isUpOrDownFormat || (market.outcomes?.length >= 2 || market.tokens?.length >= 2)) {
                    // 保存 slug
                    if (market.slug && !foundSlug) {
                        foundSlug = market.slug;
                    }
                    // 提取 outcomes/tokens
                    const outcomes = [];
                    if (market.outcomes && Array.isArray(market.outcomes)) {
                        outcomes.push(...market.outcomes);
                    }
                    if (market.tokens && Array.isArray(market.tokens)) {
                        outcomes.push(...market.tokens.map((t) => ({
                            title: t.outcome,
                            token_id: t.token_id,
                            outcome: t.outcome,
                        })));
                    }
                    // 查找 UP 和 DOWN
                    let upOutcome = null;
                    let downOutcome = null;
                    for (const outcome of outcomes) {
                        const title = (outcome.title || outcome.outcome || '').toLowerCase();
                        if (title.includes('up') || title === 'yes') {
                            upOutcome = outcome;
                        }
                        else if (title.includes('down') || title === 'no') {
                            downOutcome = outcome;
                        }
                    }
                    if (!upOutcome && !downOutcome && outcomes.length >= 2) {
                        upOutcome = outcomes[0];
                        downOutcome = outcomes[1];
                    }
                    if (upOutcome && !upTokenId) {
                        upTokenId = upOutcome.token_id || upOutcome.tokenId;
                    }
                    if (downOutcome && !downTokenId) {
                        downTokenId = downOutcome.token_id || downOutcome.tokenId;
                    }
                    if (upTokenId && downTokenId) {
                        break;
                    }
                }
            }
            // 更新缓存
            this.marketCache.set(asset, {
                upMarketId: upTokenId,
                downMarketId: downTokenId,
                lastUpdated: Date.now(),
            });
            if (upTokenId || downTokenId) {
                logger_1.logger.info(`✅ 通过市场列表找到 ${asset} 的市场: UP=${upTokenId || 'N/A'}, DOWN=${downTokenId || 'N/A'}`);
                // 如果有 slug，打印市场地址
                if (foundSlug) {
                    const marketUrl = `https://polymarket.com/event/${foundSlug}`;
                    logger_1.logger.info(`📍 市场地址: ${marketUrl}`);
                    console.log(`\n🔗 ${asset} 市场地址: ${marketUrl}\n`);
                }
            }
            else {
                logger_1.logger.warn(`⚠️ 未找到 ${asset} 的市场（已搜索 ${markets.length} 个市场）`);
            }
            return {
                upMarketId: upTokenId,
                downMarketId: downTokenId,
            };
        }
        catch (error) {
            logger_1.logger.error(`通过市场列表查找失败: ${error.message}`);
            return {};
        }
    }
    /**
     * 获取缓存的市场 ID
     */
    getCachedMarkets(asset) {
        const cached = this.marketCache.get(asset);
        if (cached) {
            return {
                upMarketId: cached.upMarketId,
                downMarketId: cached.downMarketId,
            };
        }
        return {};
    }
    /**
     * 清除缓存
     */
    clearCache() {
        this.marketCache.clear();
        logger_1.logger.info('市场缓存已清除');
    }
}
exports.MarketFinder = MarketFinder;
//# sourceMappingURL=market-finder.js.map