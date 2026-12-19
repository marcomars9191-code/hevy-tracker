# 增量需求与架构设计：动作图解、肌群人体图与训练指南（集成 exercises-dataset）

## 1. 产品需求增量（PM 产出）
- **背景**：力量训练动作库此前仅包含动作名称、肌群文本和简短备注，缺乏动作姿态示范、目标肌群可视化及完整分步要领。参考开源数据集 [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset)（1,324 个动作、180×180 缩略图、GIF 动图、目标/协同肌群及多语言步骤说明）。
- **核心边界说明**：`hasaneyldrm/exercises-dataset` 仓库提供动作静态图（`images/`）、动画 GIF（`videos/`）、结构化 JSON（`data/exercises.json`，约 17.4 MB，不含人体肌肉解剖图图片）；因此采用 **「数据集图解 + 内置双面矢量人体肌肉图组件 + 本地中文指南」** 的组合方案。
- **验收标准（AC-22 ~ AC-27）**：
  - **AC-22（模型扩展与无损迁移）**：`Exercise` 实体扩展 `datasetId`、`imageUrl`、`gifUrl`、`primaryMuscles`、`secondaryMuscles`、`instructions`、`tips`、`attribution` 字段；老版本升级时 `localDb` 自动非破坏性补全 16 个内置动作的肌群图与中文要领，不覆盖用户自定义数据。
  - **AC-23（动作示意图与 GIF 切换）**：动作库及动作选择器展示缩略示意图；详情弹窗支持在 **GIF 动图 / 静态示意图** 间切换，内置断网/加载失败占位回退，并保留数据集与媒体版权标注。已直接核验的内置映射包含：杠铃平板卧推（`0025-EIeI8Vf`）、杠铃深蹲（`0043-qXTaZnJ`）、引体向上（`0652-lBDjFxJ`）、哑铃侧平举（`0334-DsgkuIt`）。
  - **AC-24（双视图训练肌群人体图）**：纯前端 SVG 实现正面/背面人体肌群解剖图（支持浅色/深色双主题），双色高亮区分 **主练肌群（玫瑰红）** 与 **辅助/协同肌群（琥珀黄）**，下方配套中文肌群标签图例。
  - **AC-25（训练方法与注意事项）**：16 个内置动作全部预置分步训练方法与常见错误/安全注意事项；支持自定义动作编辑指南；实时训练页动作卡片右上角提供「图解指南」按钮，练中随时查看不打断计时。
  - **AC-26（在线 1,324 动作图库同步与导入）**：动作库页提供「在线图库」弹窗，按需从 `hasaneyldrm/exercises-dataset` 拉取 `data/exercises.json`，精简后缓存在 **IndexedDB**（避免超出 `localStorage` 5 MB 配额），支持一键自动匹配补全现有动作图解，以及按关键词/部位检索并导入任意动作。
  - **AC-27（移动体验与容错）**：所有远程图像开启 `loading="lazy"` 与错误兜底，所有交互接入原生触感反馈（`haptics`）与动效。

## 2. 技术架构设计（Architect 产出）
- **类型层**：`frontend/src/types/workout.ts` 新增 17 个解剖肌群枚举 `MuscleId` 与中文映射 `ANATOMY_MUSCLE_LABELS`。
- **数据层**：
  - `frontend/src/data/exerciseGuides.ts`：内置 16 个动作的解剖肌群、分步训练方法、安全注意事项、英文匹配词及已核验的 `exercises-dataset` 媒体 ID。
  - `frontend/src/storage/exerciseDatasetCache.ts`：IndexedDB 精简缓存、拉取与自动匹配引擎（`raw.githubusercontent.com` + `cdn.jsdelivr.net` 双源回退）。
  - `frontend/src/storage/localDb.ts`：扩展 CRUD 与 `enrichBuiltInExercises()` 自动迁移。
- **UI 组件层**：
  - `frontend/src/components/MuscleBodyDiagram.tsx`：正面/背面双视图矢量肌群人体图。
  - `frontend/src/components/ExerciseMediaThumb.tsx`：缩略示意图懒加载与离线回退组件。
  - `frontend/src/components/ExerciseDetailModal.tsx`：动作详情弹窗（动图/静图切换 + 肌群图 + 训练步骤 + 注意事项 + 编辑指南）。
  - `frontend/src/components/DatasetImportModal.tsx`：1,324 动作在线图库同步、自动配图与检索导入弹窗。
