# 增量需求与架构设计：数据备份导出与导入恢复（JSON / CSV）

## 1. 产品需求增量（PM 产出）
- **目标**：保障个人训练数据的完全可移植性与抗丢失能力，支持跨设备迁移与 Excel/Python 离线分析。
- **验收标准（AC-07 ~ AC-09）**：
  - **AC-07（全量 JSON 备份导出）**：点击“导出 JSON 全量备份”，生成包含版本号、导出时间、自定义动作库、训练计划模板、完整训练历史（含组明细）及体重指标的 `.json` 文件并自动下载。
  - **AC-08（训练历史 CSV 导出）**：点击“导出训练明细 CSV”，生成 UTF-8 BOM 编码（兼容 Excel 中文无乱码）的扁平化训练记录表（包含日期、训练名称、动作名称、主练肌群、组序号、组类型、重量、次数、RPE、预估 1RM、是否 PR），并自动下载。
  - **AC-09（JSON 一键导入与恢复）**：用户选择本地 `.json` 备份文件后，支持两种导入模式：
    1. **增量合并模式（Merge）**：自动匹配已有动作（按名称去重，不存在则自动建新动作），追加不存在的训练模板与历史训练记录，合并更新体重记录。
    2. **清空覆盖模式（Overwrite）**：清空现有训练记录、模板与体重数据后完整还原备份快照。

## 2. 技术架构与接口设计（Architect 产出）
- **新增后端服务**：`DataTransferService.java`（独立事务管理，支持 JSON 完整快照序列化/反序列化与 RFC-4180 转义 CSV 生成）。
- **新增 REST API**：
  - `GET /api/data/export/json`：返回完整 `BackupPayload` 对象（含 `version: "1.0"`、`exportedAt`、`exercises`、`routines`、`workouts`、`bodyMetrics`）。
  - `GET /api/data/export/csv`：返回 `text/csv; charset=UTF-8`（附带 `\uFEFF` BOM 头与 `Content-Disposition: attachment`）。
  - `POST /api/data/import/json?mode=MERGE|OVERWRITE`：接收 `BackupPayload` JSON 体，校验结构后按模式恢复数据，并返回导入统计摘要（新增动作数、恢复模板数、恢复训练数、恢复体重数）。
- **前端交互入口**：在 `DashboardPage` 底部新增「数据备份与迁移（JSON / CSV）」卡片，支持一键导出 JSON、一键导出 CSV、切换合并/覆盖模式并上传 `.json` 文件恢复，完成后自动刷新全局状态。
