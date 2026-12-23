# 增量需求与架构设计：在线图库直接合并进「动作库」页面

## 1. 产品需求增量（PM 产出）
- **背景与诉点**：原「在线图库（exercises-dataset）」以独立全屏/半屏弹窗（`DatasetImportModal`）的形式存在，用户需要先在「动作库」点击右上角按钮跳进另一个页面层，且两处维护了重复的搜索框与两级肌群筛选栏。
- **验收标准（AC-39 ~ AC-42）**：
  - **AC-39（去除独立在线图库页面/弹窗）**：移除 `frontend/src/components/DatasetImportModal.tsx` 及 `ExercisesPage` 顶部的独立弹窗入口按钮与弹窗状态，不再保留单独的在线图库页面/弹层。
  - **AC-40（内嵌同步与一键补全）**：将 `hasaneyldrm/exercises-dataset` 同步控制卡片（`下载图库 (~17MB)` / `重新同步索引`、`一键补全动作图解`、缓存数量与同步时间、进度/成功/错误提示）直接置于 `ExercisesPage` 页面内顶部。
  - **AC-41（统一检索、两级筛选与上下分区展示）**：`ExercisesPage` 仅保留一套统一搜索框与 `FineMuscleFilterBar`，并新增轻量范围切换（`全部` / `我的动作` / `在线可导入`）。默认 `全部` 视图下先展示「我的动作」，紧接着在同页下方展示去重后的「在线图库 · 可导入」列表（支持分页加载更多：首屏 40 条，每次追加 50 条）。
  - **AC-42（原地导入与只读预览）**：在「在线图库 · 可导入」区块点击 `+ 导入` 直接写入本地动作库、自动归入上方「我的动作」并弹出底部轻提示；点击动作行主体可在 `ExerciseDetailModal` 中以只读模式预览 GIF/静态图、双面肌群解剖图与中文步骤。

## 2. 技术架构设计（Architect 产出）
- **零新增依赖**：复用既有 `exerciseDatasetCache.ts`（`getCachedDatasetMeta` / `loadCachedDataset` / `syncExercisesDataset` / `findBestDatasetMatch` / `buildPatchFromDatasetItem`）、`FineMuscleFilterBar.tsx`、`ExerciseMediaThumb.tsx` 与 `ExerciseDetailModal.tsx`。
- **去重策略**：使用 `importedIdSet`（`datasetId`、`name`、`nameEn`）排除已入库动作，保证上下区块无重复条目。
- **只读预览复用**：`toPreviewExercise(item)` 将 `SlimDatasetExercise` 映射为临时 `Exercise` 对象并省略 `onUpdated` 与 `onOpenDatasetSync` 回调，自动隐藏编辑与同步按钮。
- **模块变更**：
  - `frontend/src/pages/ExercisesPage.tsx`（重构整合）：并入在线图库同步卡片、统一筛选与分区列表、原地导入 toast 与只读预览。
  - `frontend/src/components/ExerciseDetailModal.tsx`（文案与跳转微调）：无图/无步骤引导文案更新为指向动作库页顶部同步；`onOpenDatasetSync` 改为关闭弹窗并平滑滚动高亮顶部内嵌同步卡片。
  - `frontend/src/components/DatasetImportModal.tsx`（删除）：彻底移除独立在线图库弹窗组件。
