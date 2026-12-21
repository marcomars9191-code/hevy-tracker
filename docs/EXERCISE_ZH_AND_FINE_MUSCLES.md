# 增量需求与架构设计：在线图库中文化、中文搜索与 25 部位精细肌群分类

## 1. 产品需求增量（PM 产出）
- **背景与痛点**：用户真机已缓存 `hasaneyldrm/exercises-dataset` 全部 1,324 个动作，但动作列表仍显示英文原名（如 `Alternate Lateral Pulldown`、`Archer Pull Up`），无法用中文搜索；且肌群分类偏粗，无法按「三角肌前/中/后束」「上斜方肌 / 中下斜方肌」「上/中/下胸」等精细部位筛选；同时弹窗顶部副标题与按钮在手机端存在孤字换行。
- **验收标准（AC-28 ~ AC-33）**：
  - **AC-28（在线图库中文化与存量无损升级）**：在线图库主显中文名、副显英文原名，器械显示中文；对 IndexedDB 中已缓存的旧版 1,324 条英文索引（`items_v1`）读取时自动无损迁移至 `items_v2`，无需重新下载 17 MB 即可展示中文名与细化肌群。
  - **AC-29（双语/部位/别名/多词搜索）**：在线图库、动作库与选动作弹窗均支持中文动作名、英文原名、器械（中/英）、细化肌群及口语别名（如「肩膀」「二头」「三头」「斜方」「翘臀」「大腿前/后」）空格分词 AND 检索；导入本地动作库时保存中文 `name` 与英文 `englishName`，按 `datasetId` / `name` / `englishName` 三重去重。
  - **AC-30（25 个细化解剖肌群与向下兼容）**：扩展 `MuscleId` 至 25 个细化部位（含三角肌前/中/后束、上斜方肌、中下斜方肌、菱形肌、上/中/下胸、背阔肌、下背/竖脊肌、肱肌、臀中肌、上/下腹直肌、前锯肌等），并保留 5 个旧粗粒度键向后兼容映射（`chest`/`shoulders`/`traps`/`upper_back`/`abs`），保证老记录与旧 JSON 备份无损加载。
  - **AC-31（双面 SVG 人体肌群图精细分区）**：`MuscleBodyDiagram.tsx` 按 25 个细化部位独立绘制 SVG 区域路径，支持深色/浅色主题自适应及主练（玫瑰红）/ 协同（琥珀黄）双色高亮。
  - **AC-32（两级肌群联动筛选）**：封装 `FineMuscleFilterBar` 复用组件，接入在线图库、动作库及选动作弹窗，支持「大肌群 + 细化部位 + 含协同开关」联动筛选；`ExerciseDetailModal` 编辑模式按 6 大类分组编辑 25 个细化部位。
  - **AC-33（移动端排版 polish）**：修复 `DatasetImportModal` 中副标题、操作按钮孤字换行与 `全部` 标签截断问题；严格遵循仓库既有契约（`workoutApi`、`haptics`、`blue-*`、`animate-backdrop-fade`、`animate-slide-up`）。

## 2. 技术架构设计（Architect 产出）
- **保持大肌群 `MuscleGroup` 稳定**：仅细化二级 `MuscleId`，确保 `DashboardPage`、`MuscleRadarCard`、统计雷达图及后端 API 零破坏。
- **核心模块**：
  - `frontend/src/types/workout.ts`：25 标准细化肌群 + 兼容层映射 `expandLegacyMuscleIds` + 器械中文标签。
  - `frontend/src/data/exerciseTranslator.ts`：高频精确动作字典 + 健身短语规则翻译引擎 + 精细肌群分类器 + 统一双语别名检索引擎。
  - `frontend/src/data/exerciseGuides.ts`：16 个内置动作升级为细化肌群并补充英文候选与映射。
  - `frontend/src/storage/exerciseDatasetCache.ts`：IndexedDB `items_v1 -> items_v2` 自动升级、双语写入与精准匹配。
  - `frontend/src/components/FineMuscleFilterBar.tsx`：可复用两级联动筛选条。
  - `frontend/src/components/MuscleBodyDiagram.tsx`：25 部位精细矢量双面人体解剖图。
