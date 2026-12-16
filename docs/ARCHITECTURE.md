# 系统架构设计文档（Architecture Specification）

## 1. 技术栈选型
- **前端**：React 18 + TypeScript + Vite + Tailwind CSS + Lucide Icons + Recharts（图表可视化）+ Axios（API 通信）+ Vite PWA Manifest（支持手机主屏安装）。
- **后端**：Java 17 + Spring Boot 3.2 + Spring Web + Spring Data JPA + Spring Validation + Lombok。
- **数据库**：MySQL 8.0（生产/标准部署）+ H2 内存数据库（支持开箱即用本地快速启动与集成测试验证）。
- **容器化部署**：Docker Compose（一键编排 MySQL + Spring Boot API + Nginx 前端静态托管与反向代理）。

## 2. 目录结构规划
```text
hevy-tracker/
├── docs/
│   ├── PRD.md
│   └── ARCHITECTURE.md
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/hevytracker/
│       │   │   ├── HevyTrackerApplication.java
│       │   │   ├── config/ (CORS、数据初始化种子 DataSeeder)
│       │   │   ├── entity/ (Exercise, WorkoutRoutine, RoutineExercise, WorkoutSession, WorkoutSet, BodyMetric)
│       │   │   ├── dto/ (请求与响应数据传输对象)
│       │   │   ├── repository/ (Spring Data JPA Repositories)
│       │   │   ├── service/ (核心业务逻辑：1RM 计算、PR 判定、历史组数据回填)
│       │   │   └── controller/ (RESTful API 控制器)
│       │   └── resources/
│       │       └── application.yml
│       └── test/java/com/hevytracker/
│           └── WorkoutServiceTest.java
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── types/workout.ts
│       ├── api/client.ts
│       ├── components/ (RestTimerBar, ExercisePickerModal, VolumeChart)
│       ├── pages/ (DashboardPage, ActiveWorkoutPage, RoutinesPage, ExercisesPage, HistoryPage)
│       └── App.tsx
└── docker-compose.yml
```

## 3. 核心数据库模型（ER 与表结构）
1. `exercises`（动作库表）
   - `id` (BIGINT PK), `name` (VARCHAR 100, UNIQUE), `muscle_group` (VARCHAR 50: CHEST/BACK/SHOULDERS/LEGS/ARMS/CORE), `equipment` (VARCHAR 50: BARBELL/DUMBBELL/CABLE/MACHINE/BODYWEIGHT), `is_custom` (BOOLEAN), `notes` (TEXT)
2. `workout_routines`（训练计划模板表）
   - `id` (BIGINT PK), `name` (VARCHAR 100), `description` (VARCHAR 255), `created_at` (DATETIME)
3. `routine_exercises`（模板动作明细表）
   - `id` (BIGINT PK), `routine_id` (FK), `exercise_id` (FK), `order_index` (INT), `target_sets` (INT), `target_reps` (VARCHAR 20), `rest_seconds` (INT DEFAULT 90)
4. `workout_sessions`（实际训练记录主表）
   - `id` (BIGINT PK), `routine_id` (FK NULLABLE), `name` (VARCHAR 100), `start_time` (DATETIME), `end_time` (DATETIME), `duration_seconds` (INT), `total_volume` (DECIMAL 10,2), `notes` (TEXT)
5. `workout_sets`（训练组明细表）
   - `id` (BIGINT PK), `session_id` (FK), `exercise_id` (FK), `set_order` (INT), `set_type` (VARCHAR 20: WARMUP/NORMAL/DROP/FAILURE), `weight_kg` (DECIMAL 6,2), `reps` (INT), `rpe` (DECIMAL 3,1), `estimated_1rm` (DECIMAL 6,2), `is_pr` (BOOLEAN), `completed` (BOOLEAN)
6. `body_metrics`（身体围度体重表）
   - `id` (BIGINT PK), `record_date` (DATE UNIQUE), `weight_kg` (DECIMAL 5,2), `body_fat_pct` (DECIMAL 4,1), `notes` (VARCHAR 255)

## 4. RESTful API 契约
- `GET /api/exercises?muscleGroup=&keyword=`：查询动作列表
- `POST /api/exercises`：新增自定义动作
- `GET /api/exercises/{id}/last-performance`：获取某动作最近一次已完成训练的所有组数据（用于训练中 `PREVIOUS` 列参考）
- `GET /api/exercises/{id}/progress`：获取某动作历史最高预估 1RM 与容量趋势点
- `GET /api/routines` / `POST /api/routines` / `DELETE /api/routines/{id}`：训练计划模板增删查
- `GET /api/workouts` / `POST /api/workouts` / `GET /api/workouts/stats`：保存完整训练记录（自动计算总容量与 PR）、查询历史训练与统计看板数据
- `GET /api/body-metrics` / `POST /api/body-metrics`：体重指标记录与趋势查询
