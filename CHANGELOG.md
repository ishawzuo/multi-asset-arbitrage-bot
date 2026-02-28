# 更新日志

## [未发布] - 2025-12-29

### 🎉 重大改进

#### 市场发现机制优化

- **新增 Series API 查找方法**
  - 使用 Polymarket Series API (`/series/{seriesId}`) 精准查找市场
  - 自动选择交易量最大的活跃市场，确保最佳流动性
  - 支持 BTC (Series 41)、ETH (Series 40)、SOL (Series 10086)

- **改进的市场查找流程**
  1. 通过 Series API 获取系列中的所有事件
  2. 筛选活跃市场（`active: true`, `closed: false`）
  3. 按交易量排序，选择流动性最好的市场
  4. 通过 Events Slug API 获取详细信息和 CLOB Token IDs
  5. 提取 UP 和 DOWN 的 Token IDs 用于交易

- **向后兼容**
  - 如果 Series API 失败，自动回退到通用市场列表方法
  - 确保未配置的资产（BNB、AVAX、MATIC）仍能正常工作

#### 技术改进

- **代码重构**
  - 将市场查找逻辑重构为 `findMarketsBySeries()` 和 `findMarketsByList()` 两个方法
  - 改进错误处理和日志记录
  - 添加更详细的市场信息缓存（包括 slug）

- **文档更新**
  - 添加了"市场发现机制"章节，详细说明工作原理
  - 更新了核心组件说明
  - 添加了 API 端点说明和示例数据

### 🔧 修复

- 无

### 📝 文档

- 更新 `README.md`，添加市场发现机制说明
- 创建 `CHANGELOG.md` 记录版本更新

---

## 历史版本

（在此之前的版本未记录更新日志）

