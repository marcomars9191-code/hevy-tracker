package com.hevytracker.service;

import com.hevytracker.dto.BackupDtos.*;
import com.hevytracker.entity.*;
import com.hevytracker.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DataTransferService {

    private final ExerciseRepository exerciseRepository;
    private final WorkoutRoutineRepository routineRepository;
    private final WorkoutSessionRepository sessionRepository;
    private final BodyMetricRepository bodyMetricRepository;
    private final WorkoutService workoutService;

    @Transactional(readOnly = true)
    public BackupPayload exportJsonBackup() {
        List<ExerciseBackup> exercises = exerciseRepository.findAll().stream()
                .map(ex -> ExerciseBackup.builder()
                        .name(ex.getName())
                        .muscleGroup(ex.getMuscleGroup())
                        .equipment(ex.getEquipment())
                        .isCustom(ex.getIsCustom())
                        .notes(ex.getNotes())
                        .build())
                .toList();

        List<RoutineBackup> routines = routineRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(rt -> RoutineBackup.builder()
                        .name(rt.getName())
                        .description(rt.getDescription())
                        .createdAt(rt.getCreatedAt())
                        .exercises(rt.getExercises().stream()
                                .map(re -> RoutineExerciseBackup.builder()
                                        .exerciseName(re.getExercise().getName())
                                        .muscleGroup(re.getExercise().getMuscleGroup())
                                        .equipment(re.getExercise().getEquipment())
                                        .orderIndex(re.getOrderIndex())
                                        .targetSets(re.getTargetSets())
                                        .targetReps(re.getTargetReps())
                                        .restSeconds(re.getRestSeconds())
                                        .build())
                                .toList())
                        .build())
                .toList();

        List<WorkoutBackup> workouts = sessionRepository.findAllByOrderByStartTimeDesc().stream()
                .map(ws -> WorkoutBackup.builder()
                        .name(ws.getName())
                        .startTime(ws.getStartTime())
                        .endTime(ws.getEndTime())
                        .durationSeconds(ws.getDurationSeconds())
                        .totalVolume(ws.getTotalVolume())
                        .notes(ws.getNotes())
                        .sets(ws.getSets().stream()
                                .map(st -> WorkoutSetBackup.builder()
                                        .exerciseName(st.getExercise().getName())
                                        .muscleGroup(st.getExercise().getMuscleGroup())
                                        .equipment(st.getExercise().getEquipment())
                                        .setOrder(st.getSetOrder())
                                        .setType(st.getSetType())
                                        .weightKg(st.getWeightKg())
                                        .reps(st.getReps())
                                        .rpe(st.getRpe())
                                        .estimated1rm(st.getEstimated1rm())
                                        .isPr(st.getIsPr())
                                        .completed(st.getCompleted())
                                        .build())
                                .toList())
                        .build())
                .toList();

        List<BodyMetricBackup> metrics = bodyMetricRepository.findAllByOrderByRecordDateAsc().stream()
                .map(bm -> BodyMetricBackup.builder()
                        .recordDate(bm.getRecordDate())
                        .weightKg(bm.getWeightKg())
                        .bodyFatPct(bm.getBodyFatPct())
                        .notes(bm.getNotes())
                        .build())
                .toList();

        return BackupPayload.builder()
                .version("1.0")
                .exportedAt(LocalDateTime.now())
                .exercises(exercises)
                .routines(routines)
                .workouts(workouts)
                .bodyMetrics(metrics)
                .build();
    }

    @Transactional(readOnly = true)
    public String exportWorkoutsCsv() {
        StringBuilder sb = new StringBuilder();
        // 添加 UTF-8 BOM 头，保证 Excel 双击打开中文不乱码
        sb.append('\uFEFF');
        sb.append("训练日期,训练名称,训练时长(分钟),动作名称,主练肌群,器械类型,组序号,组类型,重量(kg),次数,RPE,预估1RM(kg),是否PR,训练备注\n");

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
        List<WorkoutSession> sessions = sessionRepository.findAllByOrderByStartTimeDesc();

        for (WorkoutSession s : sessions) {
            String dateStr = s.getStartTime() != null ? s.getStartTime().format(fmt) : "";
            int durationMin = s.getDurationSeconds() != null ? Math.round(s.getDurationSeconds() / 60.0f) : 0;
            for (WorkoutSet st : s.getSets()) {
                sb.append(escapeCsv(dateStr)).append(',')
                        .append(escapeCsv(s.getName())).append(',')
                        .append(durationMin).append(',')
                        .append(escapeCsv(st.getExercise() != null ? st.getExercise().getName() : "")).append(',')
                        .append(escapeCsv(st.getExercise() != null ? st.getExercise().getMuscleGroup() : "")).append(',')
                        .append(escapeCsv(st.getExercise() != null ? st.getExercise().getEquipment() : "")).append(',')
                        .append(st.getSetOrder() != null ? st.getSetOrder() : 1).append(',')
                        .append(escapeCsv(st.getSetType())).append(',')
                        .append(st.getWeightKg() != null ? st.getWeightKg() : BigDecimal.ZERO).append(',')
                        .append(st.getReps() != null ? st.getReps() : 0).append(',')
                        .append(st.getRpe() != null ? st.getRpe() : "").append(',')
                        .append(st.getEstimated1rm() != null ? st.getEstimated1rm() : BigDecimal.ZERO).append(',')
                        .append(Boolean.TRUE.equals(st.getIsPr()) ? "PR" : "").append(',')
                        .append(escapeCsv(s.getNotes()))
                        .append('\n');
            }
        }
        return sb.toString();
    }

    @Transactional
    public ImportSummary importJsonBackup(BackupPayload payload, String mode) {
        if (payload == null) {
            throw new IllegalArgumentException("备份文件内容不能为空");
        }
        boolean overwrite = "OVERWRITE".equalsIgnoreCase(mode);

        if (overwrite) {
            sessionRepository.deleteAllInBatch();
            routineRepository.deleteAllInBatch();
            bodyMetricRepository.deleteAllInBatch();
            exerciseRepository.deleteAllInBatch();
            sessionRepository.flush();
            routineRepository.flush();
            bodyMetricRepository.flush();
            exerciseRepository.flush();
        }

        Map<String, Exercise> exerciseByName = new HashMap<>();
        for (Exercise existing : exerciseRepository.findAll()) {
            exerciseByName.put(existing.getName().trim().toLowerCase(), existing);
        }

        int exCount = 0;
        if (payload.getExercises() != null) {
            for (ExerciseBackup eb : payload.getExercises()) {
                if (eb.getName() == null || eb.getName().isBlank()) continue;
                String key = eb.getName().trim().toLowerCase();
                if (!exerciseByName.containsKey(key)) {
                    Exercise created = exerciseRepository.save(Exercise.builder()
                            .name(eb.getName().trim())
                            .muscleGroup(eb.getMuscleGroup() != null ? eb.getMuscleGroup().toUpperCase() : "CHEST")
                            .equipment(eb.getEquipment() != null ? eb.getEquipment().toUpperCase() : "BARBELL")
                            .isCustom(eb.getIsCustom() != null ? eb.getIsCustom() : true)
                            .notes(eb.getNotes())
                            .build());
                    exerciseByName.put(key, created);
                    exCount++;
                }
            }
        }

        Set<String> existingRoutineNames = new HashSet<>();
        for (WorkoutRoutine rt : routineRepository.findAll()) {
            existingRoutineNames.add(rt.getName().trim().toLowerCase());
        }

        int rtCount = 0;
        if (payload.getRoutines() != null) {
            for (RoutineBackup rb : payload.getRoutines()) {
                if (rb.getName() == null || rb.getName().isBlank()) continue;
                String rKey = rb.getName().trim().toLowerCase();
                if (!overwrite && existingRoutineNames.contains(rKey)) {
                    continue;
                }
                WorkoutRoutine routine = WorkoutRoutine.builder()
                        .name(rb.getName().trim())
                        .description(rb.getDescription())
                        .createdAt(rb.getCreatedAt() != null ? rb.getCreatedAt() : LocalDateTime.now())
                        .build();

                int idx = 0;
                if (rb.getExercises() != null) {
                    for (RoutineExerciseBackup reb : rb.getExercises()) {
                        Exercise ex = resolveOrCreateExercise(
                                exerciseByName, reb.getExerciseName(), reb.getMuscleGroup(), reb.getEquipment());
                        if (ex == null) continue;
                        routine.getExercises().add(RoutineExercise.builder()
                                .routine(routine)
                                .exercise(ex)
                                .orderIndex(reb.getOrderIndex() != null ? reb.getOrderIndex() : idx++)
                                .targetSets(reb.getTargetSets() != null ? reb.getTargetSets() : 3)
                                .targetReps(reb.getTargetReps() != null ? reb.getTargetReps() : "8-12")
                                .restSeconds(reb.getRestSeconds() != null ? reb.getRestSeconds() : 90)
                                .build());
                    }
                }
                routineRepository.save(routine);
                existingRoutineNames.add(rKey);
                rtCount++;
            }
        }

        Set<String> existingWorkoutKeys = new HashSet<>();
        for (WorkoutSession ws : sessionRepository.findAll()) {
            existingWorkoutKeys.add(buildSessionFingerprint(ws.getName(), ws.getStartTime()));
        }

        int wkCount = 0;
        if (payload.getWorkouts() != null) {
            // 按时间正序恢复，保证 PR 判定按历史演进顺序准确计算
            List<WorkoutBackup> sortedWorkouts = new ArrayList<>(payload.getWorkouts());
            sortedWorkouts.sort(Comparator.comparing(
                    w -> w.getStartTime() != null ? w.getStartTime() : LocalDateTime.MIN));

            for (WorkoutBackup wb : sortedWorkouts) {
                if (wb.getName() == null || wb.getName().isBlank()) continue;
                LocalDateTime start = wb.getStartTime() != null ? wb.getStartTime() : LocalDateTime.now();
                String fp = buildSessionFingerprint(wb.getName(), start);
                if (!overwrite && existingWorkoutKeys.contains(fp)) {
                    continue;
                }

                int dur = wb.getDurationSeconds() != null ? wb.getDurationSeconds() : 2700;
                LocalDateTime end = wb.getEndTime() != null ? wb.getEndTime() : start.plusSeconds(dur);
                WorkoutSession session = WorkoutSession.builder()
                        .name(wb.getName().trim())
                        .startTime(start)
                        .endTime(end)
                        .durationSeconds(dur)
                        .notes(wb.getNotes())
                        .totalVolume(BigDecimal.ZERO)
                        .build();

                BigDecimal totalVol = BigDecimal.ZERO;
                if (wb.getSets() != null) {
                    int orderFallback = 1;
                    for (WorkoutSetBackup sb : wb.getSets()) {
                        Exercise ex = resolveOrCreateExercise(
                                exerciseByName, sb.getExerciseName(), sb.getMuscleGroup(), sb.getEquipment());
                        if (ex == null) continue;
                        BigDecimal weight = sb.getWeightKg() != null ? sb.getWeightKg() : BigDecimal.ZERO;
                        int reps = sb.getReps() != null ? sb.getReps() : 0;
                        boolean completed = sb.getCompleted() == null || sb.getCompleted();
                        BigDecimal est1rm = sb.getEstimated1rm() != null
                                ? sb.getEstimated1rm()
                                : (completed ? workoutService.calculateEstimated1RM(weight, reps) : BigDecimal.ZERO);

                        if (completed) {
                            totalVol = totalVol.add(weight.multiply(BigDecimal.valueOf(reps)));
                        }

                        session.getSets().add(WorkoutSet.builder()
                                .session(session)
                                .exercise(ex)
                                .setOrder(sb.getSetOrder() != null ? sb.getSetOrder() : orderFallback++)
                                .setType(sb.getSetType() != null ? sb.getSetType() : "NORMAL")
                                .weightKg(weight)
                                .reps(reps)
                                .rpe(sb.getRpe())
                                .estimated1rm(est1rm)
                                .isPr(Boolean.TRUE.equals(sb.getIsPr()))
                                .completed(completed)
                                .build());
                    }
                }
                session.setTotalVolume(
                        wb.getTotalVolume() != null
                                ? wb.getTotalVolume().setScale(2, RoundingMode.HALF_UP)
                                : totalVol.setScale(2, RoundingMode.HALF_UP)
                );
                sessionRepository.save(session);
                existingWorkoutKeys.add(fp);
                wkCount++;
            }
        }

        int bmCount = 0;
        if (payload.getBodyMetrics() != null) {
            for (BodyMetricBackup bmb : payload.getBodyMetrics()) {
                if (bmb.getRecordDate() == null || bmb.getWeightKg() == null) continue;
                BodyMetric entity = bodyMetricRepository.findByRecordDate(bmb.getRecordDate())
                        .orElseGet(() -> BodyMetric.builder().recordDate(bmb.getRecordDate()).build());
                entity.setWeightKg(bmb.getWeightKg());
                entity.setBodyFatPct(bmb.getBodyFatPct());
                entity.setNotes(bmb.getNotes());
                bodyMetricRepository.save(entity);
                bmCount++;
            }
        }

        return ImportSummary.builder()
                .mode(overwrite ? "OVERWRITE" : "MERGE")
                .exercisesImported(exCount)
                .routinesImported(rtCount)
                .workoutsImported(wkCount)
                .bodyMetricsImported(bmCount)
                .build();
    }

    private Exercise resolveOrCreateExercise(
            Map<String, Exercise> cache, String name, String muscleGroup, String equipment) {
        if (name == null || name.isBlank()) return null;
        String key = name.trim().toLowerCase();
        if (cache.containsKey(key)) {
            return cache.get(key);
        }
        Exercise created = exerciseRepository.save(Exercise.builder()
                .name(name.trim())
                .muscleGroup(muscleGroup != null ? muscleGroup.toUpperCase() : "CHEST")
                .equipment(equipment != null ? equipment.toUpperCase() : "BARBELL")
                .isCustom(true)
                .build());
        cache.put(key, created);
        return created;
    }

    private String buildSessionFingerprint(String name, LocalDateTime startTime) {
        String ts = startTime != null
                ? startTime.format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"))
                : "";
        return name.trim().toLowerCase() + "|" + ts;
    }

    private String escapeCsv(String val) {
        if (val == null) return "";
        boolean needQuotes = val.contains(",") || val.contains("\"") || val.contains("\n") || val.contains("\r");
        String escaped = val.replace("\"", "\"\"");
        return needQuotes ? "\"" + escaped + "\"" : escaped;
    }
}
