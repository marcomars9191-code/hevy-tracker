# Hevy Tracker · 个人力量训练与渐进超负荷日志

对标 **Hevy** 核心交互体验的纯净无社交力量训练记录软件，采用 **React 18 + TypeScript + Tailwind CSS** 前端（支持 PWA 手机主屏安装）与 **Java 17 + Spring Boot 3.2 + MySQL 8.0** 后端构建。

## 核心功能特性

1. **训练计划模板（Routines）**：自由编排分化训练模板（内置推日 Push / 拉日 Pull 示例模板），预设目标组数、次数区间与每组默认休息时长，支持一键开练或空白自由训练。
2. **沉浸式实时训练记录（Active Workout Logger）**：
   - 自动拉取每个动作上一次训练对应组数的重量与次数（`上次记录` 列对比）。
   - 支持点击组别徽章循环切换组类型：**正式组 (N)**、**热身组 (W)**、**递减组 (D)**、**力竭组 (F)**，并支持记录 **RPE（自觉用力程度）**。
   - 勾选完成一组后，底部自动弹出 **组间休息倒计时浮窗**（支持 `-15s` / `+15s` / 跳过）。
3. **自动 PR 判定与 Epley 1RM 估算**：完成训练归档时，后端自动计算单次训练总容量（Volume）与各动作预估 1RM（`Weight × (1 + Reps / 30)`），打破历史最高纪录时自动点亮 **PR 徽章**。
4. **动作库（Exercise Library）**：按胸、背、肩、腿、手臂、核心肌群与器械类型筛选，支持随时创建自定义动作与动作要点备注。
5. **渐进超负荷与肌群周容量看板（Analytics & Body Metrics）**：
   - **每周各肌群有效组数雷达图与容量建议**：自动剔除热身组，按近 7 天 / 近 28 天周均统计胸、背、肩、腿、手臂、核心 6 大肌群有效组数，基于肌肥大 MEV / MAV / MRV 区间输出分级状态徽章与疲劳/均衡调整提示。
   - 内置单次容量柱状图、单动作预估 1RM 进步曲线以及每日体重变化折线图。
6. **数据备份导出与一键恢复（JSON / CSV）**：
   - **JSON 全量备份导出与恢复**：支持一键打包导出动作库、训练计划模板、完整训练历史与体重指标，恢复时支持**增量合并（自动去重）**与**清空覆盖**两种策略。
   - **CSV 训练明细导出**：输出带 UTF-8 BOM 头的扁平化组明细表，Excel 双击打开中文无乱码，也便于 Python 离线数据分析。

## 快速启动指南

### 方式一：本地开发模式（零配置开箱即用，默认内置 H2 数据库）

1. **启动后端（端口 8080）**：
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   > 启动后会自动初始化 16 个常见力量训练动作、2 套推拉模板、历史训练示例及体重趋势数据。

2. **启动前端（端口 5173）**：
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   浏览器访问 `http://localhost:5173` 即可使用（手机局域网访问可直接添加到主屏幕作为 PWA App 使用）。

### 方式二：Docker Compose 生产级全栈部署（MySQL 8.0 持久化）

```bash
docker-compose up -d --build
```
部署完成后访问 `http://localhost:3000`。

## 仓库目录结构

- `docs/PRD.md`：产品需求文档与验收标准（AC-01 ~ AC-06）
- `docs/ARCHITECTURE.md`：系统架构、ER 数据模型与 REST API 契约
- `docs/BACKUP_FEATURE.md`：数据备份导出与恢复功能规格说明（AC-07 ~ AC-09）
- `docs/RADAR_VOLUME_FEATURE.md`：每周肌群有效组数分布雷达图与容量建议规格（AC-10 ~ AC-12）
- `backend/`：Spring Boot 3.2 服务端源码与单元测试
- `frontend/`：React + TypeScript + Tailwind CSS 前端源码
- `docker-compose.yml`：MySQL + Spring Boot + Nginx 一键编排配置
