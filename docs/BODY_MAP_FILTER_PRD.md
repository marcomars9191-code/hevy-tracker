# 交互式人体肌群图筛选重构（MVP 实现规格）

## 1. 实现概述
基于 `main`（`fd045c9`）单页内嵌动作库架构，参考 `giavinh79/react-body-highlighter` 的单面正/背切换与点选交互（零新增依赖），完成以下改造：

- **收口顶部操作**：原常驻双排大按钮同步卡收口至标题栏微图标（`+` 新建、`Sync` 刷新/下载、`⋯` 更多菜单内收纳「重新同步索引 / 一键补全动作图解 / 切换列表模式 / 重置筛选」）。仅在同步中、错误、提示或首次未缓存时展示细状态条。
- **单排控制条 + 单主蓝配色**：搜索框精简占位文案为 `搜中文 / 英文 / 肌群`；下方单排为 `正面 / 背面` 分段切换与带实时分面计数的 `器械` 下拉筛选器。筛选区全部收敛为主蓝 `#2563EB` + 中性灰阶，移除玫红（`rose-*`）强调色。
- **交互式正/背面 SVG 人体图（`InteractiveBodyFilter.tsx`）**：
  - 居中单面 SVG，无两侧密集引线，配备顶部简洁浮标（选中数量 / 跨面切换提示 / 清除按钮）。
  - 所有交互热区配置透明外扩点击区与 `pointerdown` / `pointerup` 防误触仲裁（位移 `≤ 8px` 且时长 `≤ 350ms` 才触发选区）。
  - 支持无障碍 `role="button"`、`aria-label`、`aria-pressed` 与键盘触发，并提供 `列表模式` 降级开关（持久化至 `localStorage`）。
- **运行时肌群映射与兜底（`bodyMapConfig.ts`）**：
  - 将 `exercises-dataset` 25 项细分 `MuscleId` 与 16 个可见解剖热区 + `OTHER_FULL_BODY` 统一映射。
  - **免重下 17MB 修复**：运行时识别 `cardio / cardiovascular system`，不再沿用旧缓存错误兜底的 `CHEST`；识别 `neck` 并路由至 `TRAPS` 与 `OTHER_FULL_BODY`（`NECK_OTHER`）；未归类拉伸动作兜底归入 `OTHER_FULL_BODY`（`STRETCH`）。
- **双态结果抽屉（`HALF` ↔ `FULL`）**：
  - 抓手条（`touch-action: none`）支持上/下拖拽 `≥ 40px` 或单击翻转双态；`FULL` 态收起人体图为单行筛选摘要条，`scrollTop === 0` 时明确下拉 `≥ 32px` 回缩。
  - 内置智能 0 结果解围按钮（一键开启含协同、跨大区搜索提示、清空器械保留肌群、重置筛选）。

## 2. 变更文件
- `frontend/src/data/bodyMapConfig.ts`（新增）：大区/细分/器械/兜底映射与运行时分类修正。
- `frontend/src/components/InteractiveBodyFilter.tsx`（新增）：单面交互式 SVG 人体图筛选组件。
- `frontend/src/pages/ExercisesPage.tsx`（重构）：收口头部、单排控制条、双态结果抽屉、分面动态计数、单主蓝视觉收敛与列表降级模式。
- `docs/BODY_MAP_FILTER_PRD.md`（新增）：本次 PRD 与验收标准归档（AC-43 ~ AC-52）。

## 3. 未改动模块（保持兼容）
- `MuscleBodyDiagram.tsx`、`ExerciseDetailModal.tsx`、`FineMuscleFilterBar.tsx`、`ExercisePickerModal.tsx`、`localDb.ts`、`workout.ts`、`exerciseTranslator.ts` 均保持原样，避免影响训练中选动作弹窗、详情教程与数据统计雷达图。
- 中英混排动作译名清洗与 `equipmentRaw` 细分器械升级归入后续 V2 / P2。
