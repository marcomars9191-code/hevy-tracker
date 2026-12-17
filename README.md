# Hevy Tracker · 个人力量训练与渐进超负荷日志

对标 **Hevy** 核心交互体验的纯净无社交力量训练记录软件，采用 **React 18 + TypeScript + Tailwind CSS + Capacitor (Android)** 前端与 **Java 17 + Spring Boot 3.2 + MySQL 8.0** 后端构建，内置 **服务端版本检测自动更新弹窗** 与 **GitHub Actions 云端自动出 APK 流水线**。

## 核心功能特性

1. **训练计划模板（Routines）**：自由编排分化训练模板（内置推日 Push / 拉日 Pull 示例模板），预设目标组数、次数区间与每组默认休息时长，支持一键开练或空白自由训练。
2. **沉浸式实时训练记录（Active Workout Logger）**：
   - 自动拉取每个动作上一次训练对应组数的重量与次数（`上次记录` 列对比）。
   - 支持点击组别徽章循环切换组类型：**正式组 (N)**、**热身组 (W)**、**递减组 (D)**、**力竭组 (F)**，并支持记录 **RPE**。
   - 勾选完成一组后，底部自动弹出 **组间休息倒计时浮窗**（支持 `-15s` / `+15s` / 跳过）。
3. **自动 PR 判定与 Epley 1RM 估算**：归档训练时后端自动计算单次训练总容量（Volume）与各动作预估 1RM（`Weight × (1 + Reps / 30)`），打破历史最高纪录时自动点亮 **PR 徽章**。
4. **动作库（Exercise Library）**：按胸、背、肩、腿、手臂、核心肌群与器械类型筛选，支持随时创建自定义动作与动作要点备注。
5. **渐进超负荷与肌群周容量看板（Analytics & Body Metrics）**：
   - **每周各肌群有效组数雷达图与容量建议**：自动剔除热身组，按近 7 天 / 近 28 天周均统计 6 大肌群有效组数，基于 MEV / MAV / MRV 区间输出分级状态与调整建议。
   - 内置单次容量柱状图、单动作预估 1RM 进步曲线以及每日体重变化折线图。
6. **数据备份导出与一键恢复（JSON / CSV）**：支持全量 JSON 备份（增量合并 / 清空覆盖双模式）与带 UTF-8 BOM 的 Excel 友好 CSV 导出。
7. **Android 原生 APK + 自动更新提示弹窗**：
   - 支持通过 GitHub Actions 云端自动构建可安装的 `.apk`，无需本地安装 Android Studio。
   - App 内置「服务器 / 更新」设置面板，随时切换并测试阿里云服务器地址。
   - 每次启动自动请求 `GET /api/app/version`，当服务端版本号高于客户端时自动弹出 **「发现新版本，是否更新？」** 通知卡片。

## 快速启动与部署指南

### 方式一：阿里云 2核2G 服务器部署（Docker Compose，已做低内存优化）

```bash
git clone https://github.com/marcomars9191-code/hevy-tracker.git
cd hevy-tracker
docker-compose up -d --build
```
> 已针对 2核2G 内存限制 MySQL（~200MB）与 Spring Boot JVM（~384MB），建议额外配置 2GB Swap 兜底。部署完成后，Web 端访问 `http://你的服务器IP:3000`，Android APK 的服务器地址填写 `http://你的服务器IP:3000/api`。

### 方式二：激活 GitHub Actions 云端自动打 APK

1. 将仓库中的 `docs/build-android-apk.yml` 移动到 `.github/workflows/build-android-apk.yml`：
   ```bash
   mkdir -p .github/workflows
   mv docs/build-android-apk.yml .github/workflows/build-android-apk.yml
   git add . && git commit -m "ci: enable Android APK workflow" && git push
   ```
2. 打开 GitHub 仓库的 **Actions -> Build Android APK -> Run workflow**，填入你的阿里云地址（如 `http://47.x.x.x:3000/api`）和版本号，等待 ~3 分钟即可在 Artifacts 下载 `.apk` 安装到手机。
3. 推送 `v*` 标签（如 `git tag v1.1.0 && git push origin v1.1.0`）时，将自动创建 **GitHub Release** 并附带 APK 下载包。
4. **触发手机端“是否更新”弹窗**：在阿里云服务器调大环境变量 `APP_VERSION_CODE`（如 `2`）、更新 `APP_VERSION_NAME` 与 `APP_DOWNLOAD_URL` 后执行 `docker-compose up -d backend`，手机打开 App 即自动弹窗提醒！

### 方式三：本地开发模式（默认内置 H2 数据库）

```bash
# 启动后端 (端口 8080)
cd backend && mvn spring-boot:run

# 新开终端启动前端 (端口 5173)
cd frontend && npm install && npm run dev
```

## 仓库目录结构

- `docs/`：产品需求（PRD）、架构设计、备份规格、雷达图规格、Android 更新机制及 CI 工作流模板
- `backend/`：Spring Boot 3.2 服务端源码与单元测试
- `frontend/`：React + TypeScript + Tailwind CSS + Capacitor Android 配置
- `docker-compose.yml`：2核2G 服务器低内存优化版全栈编排配置
