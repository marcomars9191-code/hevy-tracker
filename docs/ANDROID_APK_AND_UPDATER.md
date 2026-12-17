# 增量需求与架构设计：Capacitor Android APK 打包、版本更新弹窗与 CI 自动化

## 1. 产品需求增量（PM 产出）
- **目标**：让 `hevy-tracker` 支持原生 Android APK 安装运行，连接自建阿里云服务器（2核2G）；每当项目发布新版本时，手机端启动 App 可自动弹出「发现新版本，是否更新？」通知弹窗，并支持通过 GitHub Actions 云端自动构建 APK，无需本地安装 Android Studio。
- **验收标准（AC-13 ~ AC-15）**：
  - **AC-13（Capacitor Android 工程与动态服务器配置）**：前端集成 Capacitor 配置，支持在 APK 环境下连接自定义后端服务器（支持 HTTP/HTTPS），并在 App 内提供「服务器地址设置与连通性检测」弹窗，随时切换本地/阿里云地址。
  - **AC-14（服务端版本检测与自动更新弹窗）**：后端暴露 `GET /api/app/version`，返回最新 `versionCode`、`versionName`、`releaseNotes`、`downloadUrl` 与 `forceUpdate`；App 启动时自动比对内置版本号，当 `server.versionCode > local.versionCode` 时弹出更新确认卡片，用户可点击「立即下载更新」或「稍后提醒」（非强制时）。
  - **AC-15（GitHub Actions 云端自动出 APK）**：配置 `.github/workflows/build-android-apk.yml`，每次向 `main` 推送前端代码、推送 `v*` 标签或手动触发时，云端自动完成前端构建、`cap sync android` 与 Gradle 编译，输出可安装的 `hevy-tracker-vX.Y.Z.apk`（Tag 触发时自动发布到 GitHub Release）。

## 2. 技术架构设计（Architect 产出）
- **后端版本配置**：通过 `AppVersionProperties` 绑定 `application.yml` 中的 `app.version.*`（支持 Docker 环境变量热更新，无需重编后端即可发布新版本通知）。
- **前端版本注入**：通过 Vite 环境变量 `VITE_APP_VERSION_CODE`、`VITE_APP_VERSION_NAME` 与 `VITE_API_BASE_URL` 在构建 APK 时注入。
- **2核2G 阿里云服务器内存优化**：在 `docker-compose.yml` 中为 MySQL 8.0 与 Spring Boot JVM 增加低内存参数，确保总内存稳定在 1GB 以内。
