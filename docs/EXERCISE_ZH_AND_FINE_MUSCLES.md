# 增量需求与架构设计：在线图库中文检索与精细肌群分类

## 1. 产品需求增量（PM 产出）
- **背景**：基于真机截图反馈，`在线图库（exercises-dataset）` 目前已缓存 1,324 个动作，但仍存在三项核心体验问题：
  1. 动作列表仅显示英文原名，搜索框提示只支持英文检索。
  2. `hasaneyldrm/exercises-dataset` 仓库的 `data/exercises.json` 字段中 `name` 仅含英文（中文内容位于 `instruction_steps.zh` / `instructions.zh`），且此前解析逻辑未优先读取 `instruction_steps.zh` 数组。
  3. 肌群筛选仅提供 6 大部位（胸、背、肩、腿、手臂、核心），无法细化筛选到如「上斜方肌」「中下斜方肌」「三角肌前/中/后束」「肩袖肌群」「上胸/下胸」「肱肌/肱桡肌」「下腹」「臀中/小肌」等目标肌群。
  4. 移动端小屏下弹窗副标题与「一键补全现有动作图解」按钮出现单字换行（如「解」孤行）。
- **验收标准（AC-28 ~ AC-32）**：
  - **AC-28（在线图库中文化）**：内置离线健身术语字典与复合词翻译引擎（`exerciseTranslator.ts`），为全部 1,324 个动作生成中文名为主标题、英文原名为副标题；器械与目标肌群均展示中文；导入本地动作库时优先写入中文名，并在 `notes` / `nameEn` 中保留英文原名以便溯源。
  - **AC-29（中/英文联合检索与别称联想）**：在线图库、本地动作库与动作选择器均支持按中文动作名、英文原名、细分肌群中英文、器械中英文及常见别称（如搜索「三角肌」命中前/中/后束与肩袖，搜索「斜方肌」命中上/中下斜方肌）联合检索；支持空格多词组合过滤。
  - **AC-30（精细肌群分类与双层筛选）**：将原 17 个解剖肌群细化为 **26 个精细解剖肌群**（兼容旧版 `shoulders`、`traps` 字段），在「在线图库」「动作库」「动作选择器」提供 **大部位 → 细分肌群** 两层筛选；默认主练命中排在最前，并提供「仅看主练」快捷切换；同步升级 `MuscleBodyDiagram` 双面 SVG 解剖图对应高亮区域。
  - **AC-31（无损升级既有缓存，免重下 17 MB）**：针对已缓存 `items_v1` 的设备，打开在线图库时自动在本地完成中文化、细分肌群重算并迁移写入 `items_v2`；点击「重新同步索引」则优先解析官方 `instruction_steps.zh` 步骤数组。老版本本地 16 个内置动作无损升级为细分肌群 ID。
  - **AC-32（移动端排版修复与预览）**：修复副标题与按钮孤字换行；在线图库条目支持点击预览 GIF/静态图、细分肌群人体图与中文步骤后再决定导入。

## 2. 技术架构设计（Architect 产出）
- **类型层**：`frontend/src/types/workout.ts` 扩展 26 个细分 `MuscleId` + 2 个旧版兼容别名，提供 `REFINED_MUSCLE_GROUPS`、`HOT_SUB_MUSCLES`、`expandMuscleIds()`、`matchesSubMuscleFilter()` 等公共工具。
- **翻译与分类引擎**：新增 `frontend/src/data/exerciseTranslator.ts`：
  - `EXACT_EXERCISE_ZH`（高频经典动作精准词典）+ `FITNESS_PHRASES_ZH`（按长度降序匹配的器材/体位/握法/动作复合词库）+ 去重与中文语序规整。
  - `inferRefinedMusclesFromExercise()` 结合原始 `target`、`secondary_muscles` 与动作英文关键词推导精细主练/协同肌群。
  - `matchesExerciseSearch()` 多词模糊 + 肌群/器械同义词匹配。
- **存储与数据层**：
  - `frontend/src/storage/exerciseDatasetCache.ts`：升级至 `items_v2`，自动无缝迁移旧版 `items_v1`；优先提取 `instruction_steps.zh`。
  - `frontend/src/data/exerciseGuides.ts`：16 个内置动作升级为精细 `MuscleId`。
  - `frontend/src/storage/localDb.ts`：自动检测旧版粗粒度默认肌群并无损升级为细分肌群，保留用户手动修改与历史记录。
- **UI 组件层**：`MuscleBodyDiagram.tsx`、`DatasetImportModal.tsx`、`ExercisesPage.tsx`、`ExercisePickerModal.tsx`、`ExerciseDetailModal.tsx`。
