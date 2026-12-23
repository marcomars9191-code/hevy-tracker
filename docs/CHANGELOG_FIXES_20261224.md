# 增量修改日志落地（AC-53 ~ AC-58）

基于 `Hevy-tracker修改日志.docx` 与真机截图反馈，完成以下 6 项修复与增强（`6e7cda3` 已提前修复上轮 3 项观察问题）：

- **AC-53（备份与恢复迁入设置）**：新增 `frontend/src/components/DataBackupSection.tsx`，保留全部 5 项控件（导出 JSON、导出 CSV、复制 JSON 到剪贴板安卓兜底、恢复策略下拉、选择 JSON 恢复）；从 `DashboardPage.tsx` 移除原卡片，统一挂载于 `ServerSettingsModal.tsx`。
- **AC-54（消除 `040` / `022555` 前导零）**：新增 `frontend/src/utils/numberInput.ts`；`ActiveWorkoutPage.tsx` 将重量/次数/RPE 输入框切换为 `type="text"` + `inputMode` + 字符串草稿态，实时清洗前导零与非法字符，失焦与提交时归一写回；同步应用至 `RoutinesPage.tsx` 的组数与休息时长输入。
- **AC-55（模板多选动作）**：`ExercisePickerModal.tsx` 向后兼容新增 `multiSelect`、`existingExerciseIds`、`onConfirmMultiple`；在新建/编辑模板时可连续勾选多个动作并显示「已在计划中」角标，通过底部吸底按钮一次批量加入模板。
- **AC-56（单组异常重量/次数/RPE 底部弹窗）**：新增 `frontend/src/utils/workoutAnomaly.ts` 与 `frontend/src/components/AnomalyWarningSheet.tsx`，拦截重量 `> 500kg`、相对历史重量突增 `≥ 3×` 且差值 `≥ 60kg`、次数 `> 100`、RPE 超出 `1–10`；支持「去修改」（滚动聚焦全选对应输入框）或「忽略并完成本组」，改值后重新检测。
- **AC-57（异常练习总时长底部弹窗）**：结束训练时检测总时长异常偏长（`> 180` 分钟）或异常偏短（`≥ 6` 组且 `< 10` 分钟，或 `≥ 3` 组且 `< 3` 分钟），支持直接在底部弹窗内修改总时长（附 `30/45/60/90/120` 分钟快捷胶囊）并按新时长归档，或忽略继续。
- **AC-58（训练计划 `⋯` 菜单：复制/编辑/删除）**：`localDb.ts` 与 `client.ts` 新增 `updateRoutine`；`RoutinesPage.tsx` 卡片右上角改为 `MoreVertical`（`⋯`）下拉菜单（复制计划、编辑计划、删除计划含二次确认）；编辑模式复用表单回填动作，支持上/下移排序、修改组数/次数/休息时长及多选增删动作。
