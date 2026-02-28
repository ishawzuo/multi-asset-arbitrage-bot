"use strict";
/**
 * 模拟价格变动测试脚本
 * 用于模拟BTC价格异常变动，触发套利流程
 */
Object.defineProperty(exports, "__esModule", { value: true });
const index_1 = require("./index");
const logger_1 = require("./utils/logger");
async function simulateBTCPriceChange() {
    logger_1.logger.info('🎭 开始模拟BTC价格变动测试...');
    // 创建机器人实例
    const bot = new index_1.ArbitrageBot();
    try {
        // 启用模拟模式（在初始化之前）
        bot.setMockMode(true);
        logger_1.logger.info('✅ 已启用模拟模式');
        // 初始化机器人（start方法内部会调用initialize，但我们需要在初始化后设置价格）
        // 所以我们需要手动初始化，设置价格，然后启动
        logger_1.logger.info('正在初始化机器人...');
        await bot.initialize();
        // 模拟BTC价格异常变动
        // 假设当前BTC价格为 $50,000，模拟上涨5%（这是一个明显的变动）
        const basePrice = 50000; // 15个周期前的价格
        const changePct = 0.05; // 上涨5%
        logger_1.logger.info('\n' + '='.repeat(60));
        logger_1.logger.info('📈 模拟BTC价格异常变动');
        logger_1.logger.info('='.repeat(60));
        logger_1.logger.info(`基准价格（15周期前）: $${basePrice.toFixed(2)}`);
        logger_1.logger.info(`价格变动: ${(changePct * 100).toFixed(2)}%`);
        logger_1.logger.info(`预期新价格: $${(basePrice * (1 + changePct)).toFixed(2)}`);
        logger_1.logger.info('='.repeat(60) + '\n');
        // 模拟价格变动
        await bot.simulatePriceChange('BTC', basePrice, changePct);
        logger_1.logger.info('✅ 价格变动已模拟');
        logger_1.logger.info('🤖 机器人将继续运行，检测套利机会...');
        logger_1.logger.info('💡 套利检测器应该能够检测到价格差异并触发套利流程\n');
        // 启动机器人（start方法会检查是否已初始化，避免重复）
        // 我们需要修改start方法以避免重复初始化，或者手动启动监控循环
        // 为了简单，我们直接调用start，但需要修改start方法以支持跳过初始化
        // 或者我们可以直接启动监控循环
        await bot.start();
        // 让机器人运行一段时间（例如30秒），观察套利检测
        logger_1.logger.info('⏱️  机器人将运行30秒以检测套利机会...');
        await new Promise(resolve => setTimeout(resolve, 30000));
        // 可以选择继续运行，或停止
        logger_1.logger.info('\n📊 测试完成。您可以：');
        logger_1.logger.info('  - 按 Ctrl+C 停止机器人');
        logger_1.logger.info('  - 或者让机器人继续运行以观察实际套利执行\n');
        // 注意：这里不自动停止，让用户手动停止以便观察
    }
    catch (error) {
        logger_1.logger.error(`❌ 测试过程中出错: ${error.message}`);
        logger_1.logger.error(error.stack);
        await bot.stop();
        process.exit(1);
    }
}
// 处理优雅关闭
process.on('SIGINT', async () => {
    logger_1.logger.info('\n正在停止测试...');
    process.exit(0);
});
process.on('SIGTERM', async () => {
    logger_1.logger.info('\n正在停止测试...');
    process.exit(0);
});
// 运行测试
simulateBTCPriceChange().catch((error) => {
    logger_1.logger.error(`启动测试失败: ${error.message}`);
    process.exit(1);
});
//# sourceMappingURL=simulate-price-change.js.map