# 增量需求与架构设计：在线图库中文化检索 & 24 项精细肌群分类

## 1. 产品需求增量（PM 产出）
- **背景与截图问题（来自 `13179.jpg` 真机截图）**：
  1. 「在线图库（exercises-dataset）」1,324 个动作已完成本地缓存，但动作名称、搜索占位符与部分筛选体验均为英文主导，中文用户检索效率低。
  2. 现有 6 大肌群筛选粒度过粗（且移动端横滑第 7 项 `核心` 被裁切），用户需要细化到 **三角肌前/中/后束、肩袖肌群、上斜方肌、中/下斜方肌、菱形肌、上胸、臀中/小肌、肱肌、前锯肌** 等精细解剖部位。
  3. 移动端标题副文案（`...图` / `解`）与绿色按钮文案（`一键补全现有动作图` / `解`）存在单字孤行换行。
- **事实边界**：`hasaneyldrm/exercises-dataset` 提供中文分步说明（`instructions.zh`、`instruction_steps.zh`），但 **动作名 (`name`)、部位 (`body_part`)、目标肌群 (`target`)、器械 (`equipment`) 均为英文**。因此采用 **「本地离线英中健身翻译词典 + 数据集 `instruction_steps.zh` 优先提取 + 双语检索别名索引」** 方案，无需调用外部翻译接口。
- **验收标准（AC-28 ~ AC-32）**：
  - **AC-28（在线图库中文化展示）**：列表主标题显示中文译名，下方副行保留英文原名；大类、细分肌群、器械均以中文展示；导入到本地动作库时默认使用中文名并在备注保留英文原名。
  - **AC-29（中/英文及同义别名搜索）**：支持用中文动作名、英文原名、常用缩写/别名（如「卧推」「高位下拉」「引体」「硬拉」「后束」「上斜方」「绳索」）、细分肌群或器械实时过滤。
  - **AC-30（24 项精细肌群分类与二级筛选）**：保留 6 大类兼容既有雷达图与记录统计，将解剖肌群从 17 项细化至 24 项标准细分肌群（兼容 `shoulders` / `traps` / `upper_back` 旧 ID）；在线图库、动作库与选动作弹窗统一支持 **「大类 → 细分肌群」二级筛选**，并支持切换 **仅主练 / 含协同肌群**。
  - **AC-31（无损热升级已有缓存与本地数据）**：手机端已缓存的 IndexedDB `items_v1` 无需重新下载 17 MB JSON 即可在读取时自动补全中文译名、搜索索引与精细肌群；`localDb` 中 16 个内置动作无损升级到精细肌群，保留用户自定义动作、模板与训练记录。
  - **AC-32（移动端排版修复）**：修复「在线图库」弹窗副标题与按钮的单字换行问题，精简顶部大类胶囊为 2 字短标签（全部/胸部/背部/肩部/腿臀/手臂/核心），确保常见手机宽度下完整展示。

## 2. 技术架构设计（Architect 产出）
- `frontend/src/types/workout.ts`：扩展 `MuscleId` 至 24 个标准细分肌群 + 3 个向后兼容旧 ID；新增 `CANONICAL_MUSCLE_IDS`、`SUB_MUSCLES_BY_GROUP`、`LEGACY_MUSCLE_EXPANSION`、`matchesSubMuscle`、`EQUIPMENT_ZH_LABELS`、`MUSCLE_GROUP_SHORT_LABELS`。
- `frontend/src/data/exerciseTranslator.ts`：内置离线健身英中翻译引擎（精确短语优先 + 器械/姿势/握法/核心动作语序重组）、英文原肌群名中文映射及检索别名扩展器。
- `frontend/src/data/exerciseGuides.ts`：升级 16 个内置动作的精细肌群标注；新增 `inferRefinedMuscles(target, secondaryRaw, nameEn)`，结合动作名语义细分前后中束、上下斜方肌、上胸、肱肌、肩袖肌群与臀中小肌。
- `frontend/src/storage/exerciseDatasetCache.ts`：新增 `nameZh`/`nameEn`/`searchText` 字段；优先提取 `instruction_steps.zh` 数组；读取旧版缓存时自动离线重算中文与细分肌群。
- `frontend/src/storage/localDb.ts`：版本化安全迁移 16 个内置动作至精细肌群。
- `frontend/src/components/MuscleBodyDiagram.tsx`：正面/背面 SVG 新增上胸、三角肌前/中束、上/中下斜方肌、菱形肌、肩袖肌群、前锯肌、肱肌、臀中/小肌独立高亮区域。
- `frontend/src/components/DatasetImportModal.tsx`、`ExerciseDetailModal.tsx`、`pages/ExercisesPage.tsx`、`components/ExercisePickerModal.tsx`：接入二级细分肌群筛选、双语展示检索与移动端排版优化。
