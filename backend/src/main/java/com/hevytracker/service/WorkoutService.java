package com.hevytracker.service;

import com.hevytracker.dto.WorkoutDtos.*;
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
public class WorkoutService {

    private final ExerciseRepository exerciseRepository;
    private final WorkoutRoutineRepository routineRepository;
    private final WorkoutSessionRepository sessionRepository;
    private final WorkoutSetRepository setRepository;

    private static final List<String> CANONICAL_MUSCLE_GROUPS = List.of(
            "CHEST", "BACK", "SHOULDERS", "LEGS", "ARMS", "CORE"
    );

    private static final Map<String, String> MUSCLE_LABELS = Map.of(
            "CHEST", "胸部",
            "BACK", "背部",
            "SHOULDERS", "肩部",
            "LEGS", "腿部",
            "ARMS", "手臂",
            "CORE", "核心"
    );

    /**
     * Epley Formula: 1RM = Weight * (1 + Reps / 30)
     */
    public BigDecimal calculateEstimated1RM(BigDecimal weightKg, int reps) {
        if (weightKg == null || weightKg.compareTo(BigDecimal.ZERO) <= 0 || reps <= 0) {
            return BigDecimal.ZERO;
        }
        if (reps == 1) {
            return weightKg.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal multiplier = BigDecimal.ONE.add(
                BigDecimal.valueOf(reps).divide(BigDecimal.valueOf(30), 4, RoundingMode.HALF_UP)
        );
        return weightKg.multiply(multiplier).setScale(2, RoundingMode.HALF_UP);
    }

    @Transactional
    public WorkoutSession completeWorkout(CreateWorkoutRequest req) {
        LocalDateTime endTime = req.getEndTime() != null ? req.getEndTime() : LocalDateTime.now();
        int duration = req.getDurationSeconds() != null ? req.getDurationSeconds() : 2700;
        LocalDateTime startTime = req.getStartTime() != null ? req.getStartTime() : endTime.minusSeconds(duration);

        WorkoutSession session = WorkoutSession.builder()
                .routineId(req.getRoutineId())
                .name(req.getName())
                .startTime(startTime)
                .endTime(endTime)
                .durationSeconds(duration)
                .notes(req.getNotes())
                .totalVolume(BigDecimal.ZERO)
                .build();

        Map<Long, BigDecimal> historicalMax1rmCache = new HashMap<>();
        BigDecimal totalVolume = BigDecimal.ZERO;

        for (WorkoutSetRequest setReq : req.getSets()) {
            Exercise exercise = exerciseRepository.findById(setReq.getExerciseId())
                    .orElseThrow(() -> new IllegalArgumentException("Exercise not found: " + setReq.getExerciseId()));

            boolean isCompleted = Boolean.TRUE.equals(setReq.getCompleted());
            BigDecimal est1rm = isCompleted ? calculateEstimated1RM(setReq.getWeightKg(), setReq.getReps()) : BigDecimal.ZERO;

            BigDecimal prevMax = historicalMax1rmCache.computeIfAbsent(exercise.getId(),
                    id -> setRepository.findMaxEstimated1rmByExerciseId(id).orElse(BigDecimal.ZERO));

            boolean isPr = false;
            if (isCompleted && !"WARMUP".equalsIgnoreCase(setReq.getSetType()) && est1rm.compareTo(prevMax) > 0) {
                isPr = true;
                historicalMax1rmCache.put(exercise.getId(), est1rm);
            }

            if (isCompleted) {
                BigDecimal setVolume = setReq.getWeightKg().multiply(BigDecimal.valueOf(setReq.getReps()));
                totalVolume = totalVolume.add(setVolume);
            }

            WorkoutSet workoutSet = WorkoutSet.builder()
                    .session(session)
                    .exercise(exercise)
                    .setOrder(setReq.getSetOrder())
                    .setType(setReq.getSetType() != null ? setReq.getSetType() : "NORMAL")
                    .weightKg(setReq.getWeightKg())
                    .reps(setReq.getReps())
                    .rpe(setReq.getRpe())
                    .estimated1rm(est1rm)
                    .isPr(isPr)
                    .completed(isCompleted)
                    .build();

            session.getSets().add(workoutSet);
        }

        session.setTotalVolume(totalVolume.setScale(2, RoundingMode.HALF_UP));
        return sessionRepository.save(session);
    }

    @Transactional
    public WorkoutRoutine createRoutine(CreateRoutineRequest req) {
        WorkoutRoutine routine = WorkoutRoutine.builder()
                .name(req.getName())
                .description(req.getDescription())
                .build();

        int index = 0;
        for (RoutineExerciseDto item : req.getExercises()) {
            Exercise exercise = exerciseRepository.findById(item.getExerciseId())
                    .orElseThrow(() -> new IllegalArgumentException("Exercise not found: " + item.getExerciseId()));
            RoutineExercise re = RoutineExercise.builder()
                    .routine(routine)
                    .exercise(exercise)
                    .orderIndex(item.getOrderIndex() != null ? item.getOrderIndex() : index++)
                    .targetSets(item.getTargetSets())
                    .targetReps(item.getTargetReps() != null ? item.getTargetReps() : "8-12")
                    .restSeconds(item.getRestSeconds() != null ? item.getRestSeconds() : 90)
                    .build();
            routine.getExercises().add(re);
        }
        return routineRepository.save(routine);
    }

    public StatsResponse getStats() {
        List<WorkoutSession> sessions = sessionRepository.findAllByOrderByStartTimeDesc();
        BigDecimal totalVol = sessions.stream()
                .map(WorkoutSession::getTotalVolume)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalPrs = sessions.stream()
                .flatMap(s -> s.getSets().stream())
                .filter(ws -> Boolean.TRUE.equals(ws.getIsPr()))
                .count();

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MM-dd");
        List<WorkoutSession> chronological = new ArrayList<>(sessions);
        Collections.reverse(chronological);

        List<DailyVolumePoint> points = chronological.stream().map(s -> {
            DailyVolumePoint p = new DailyVolumePoint();
            p.setDate(s.getStartTime().format(fmt));
            p.setWorkoutName(s.getName());
            p.setVolume(s.getTotalVolume());
            return p;
        }).toList();

        StatsResponse resp = new StatsResponse();
        resp.setTotalWorkouts(sessions.size());
        resp.setTotalVolumeKg(totalVol);
        resp.setTotalPrs(totalPrs);
        resp.setVolumeTrend(points);
        return resp;
    }

    public WeeklyMuscleVolumeResponse getWeeklyMuscleVolume(int rawDays) {
        int days = (rawDays == 28) ? 28 : 7;
        double weeks = days / 7.0;
        LocalDateTime cutoff = LocalDateTime.now().minusDays(days);

        Map<String, Integer> setCounts = new LinkedHashMap<>();
        Map<String, BigDecimal> volumeByGroup = new LinkedHashMap<>();
        for (String group : CANONICAL_MUSCLE_GROUPS) {
            setCounts.put(group, 0);
            volumeByGroup.put(group, BigDecimal.ZERO);
        }

        List<WorkoutSession> recentSessions = sessionRepository.findAllByOrderByStartTimeDesc().stream()
                .filter(s -> s.getStartTime() != null && !s.getStartTime().isBefore(cutoff))
                .toList();

        int totalWorkingSets = 0;
        for (WorkoutSession session : recentSessions) {
            for (WorkoutSet ws : session.getSets()) {
                if (!Boolean.TRUE.equals(ws.getCompleted())) continue;
                if ("WARMUP".equalsIgnoreCase(ws.getSetType())) continue;
                if (ws.getExercise() == null || ws.getExercise().getMuscleGroup() == null) continue;

                String group = ws.getExercise().getMuscleGroup().toUpperCase();
                if (!setCounts.containsKey(group)) continue;

                setCounts.put(group, setCounts.get(group) + 1);
                BigDecimal setVol = ws.getWeightKg().multiply(BigDecimal.valueOf(ws.getReps()));
                volumeByGroup.put(group, volumeByGroup.get(group).add(setVol));
                totalWorkingSets++;
            }
        }

        List<MuscleVolumeItem> items = new ArrayList<>();
        List<String> lowGroups = new ArrayList<>();
        List<String> highGroups = new ArrayList<>();

        for (String group : CANONICAL_MUSCLE_GROUPS) {
            int sets = setCounts.get(group);
            double weeklyAvg = BigDecimal.valueOf(sets / weeks)
                    .setScale(1, RoundingMode.HALF_UP)
                    .doubleValue();
            String label = MUSCLE_LABELS.getOrDefault(group, group);

            String status;
            String advice;
            if (weeklyAvg < 6.0) {
                status = "LOW";
                advice = "低于最低有效容量（MEV），建议本周补充 1~2 个动作达到 8~12 组";
                lowGroups.add(label);
            } else if (weeklyAvg < 10.0) {
                status = "MAINTENANCE";
                advice = "处于维持/起步区间，增肌期可逐步增加至 10~16 组";
            } else if (weeklyAvg <= 20.0) {
                status = "OPTIMAL";
                advice = "处于黄金增肌容量区间（MAV），保持渐进超负荷即可";
            } else {
                status = "HIGH";
                advice = "接近最大可恢复容量（MRV），注意关节与睡眠恢复，必要时安排减载";
                highGroups.add(label);
            }

            items.add(MuscleVolumeItem.builder()
                    .muscleGroup(group)
                    .label(label)
                    .workingSets(sets)
                    .weeklyAvgSets(weeklyAvg)
                    .totalVolumeKg(volumeByGroup.get(group).setScale(1, RoundingMode.HALF_UP))
                    .status(status)
                    .recommendedRange("10-20 组/周")
                    .advice(advice)
                    .build());
        }

        double weeklyAvgTotal = BigDecimal.valueOf(totalWorkingSets / weeks)
                .setScale(1, RoundingMode.HALF_UP)
                .doubleValue();

        String overallAdvice;
        if (totalWorkingSets == 0) {
            overallAdvice = "近 " + days + " 天暂无有效正式组记录，先从推拉模板开始本周第一次训练吧！";
        } else if (!highGroups.isEmpty()) {
            overallAdvice = String.join("、", highGroups) + " 周容量偏高，请注意疲劳管理与睡眠恢复，避免过度训练。";
        } else {
            double chestAvg = items.stream().filter(i -> "CHEST".equals(i.getMuscleGroup())).findFirst().map(MuscleVolumeItem::getWeeklyAvgSets).orElse(0.0);
            double backAvg = items.stream().filter(i -> "BACK".equals(i.getMuscleGroup())).findFirst().map(MuscleVolumeItem::getWeeklyAvgSets).orElse(0.0);
            if (chestAvg > 0 && backAvg == 0) {
                overallAdvice = "近期推类（胸部）容量明显高于拉类（背部），建议尽快安排一次背部拉日训练以维持肩背体态平衡。";
            } else if (!lowGroups.isEmpty()) {
                overallAdvice = "当前 " + String.join("、", lowGroups) + " 刺激组数偏低，下次训练可优先补足这些薄弱肌群。";
            } else {
                overallAdvice = "各主要肌群容量分布均衡且处于高效增肌区间，继续稳步推进重量或次数！";
            }
        }

        return WeeklyMuscleVolumeResponse.builder()
                .days(days)
                .totalWorkingSets(totalWorkingSets)
                .weeklyAvgTotalSets(weeklyAvgTotal)
                .overallAdvice(overallAdvice)
                .muscles(items)
                .build();
    }

    public List<Map<String, Object>> getExerciseProgress(Long exerciseId) {
        List<WorkoutSet> sets = setRepository.findAllCompletedByExerciseIdOrderByDate(exerciseId);
        Map<Long, Map<String, Object>> bySession = new LinkedHashMap<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MM-dd");

        for (WorkoutSet ws : sets) {
            Long sessionId = ws.getSession().getId();
            bySession.computeIfAbsent(sessionId, k -> {
                Map<String, Object> m = new HashMap<>();
                m.put("date", ws.getSession().getStartTime().format(fmt));
                m.put("max1rm", BigDecimal.ZERO);
                m.put("maxWeight", BigDecimal.ZERO);
                return m;
            });
            Map<String, Object> entry = bySession.get(sessionId);
            BigDecimal currentMax1rm = (BigDecimal) entry.get("max1rm");
            if (ws.getEstimated1rm() != null && ws.getEstimated1rm().compareTo(currentMax1rm) > 0) {
                entry.put("max1rm", ws.getEstimated1rm());
            }
            BigDecimal currentMaxW = (BigDecimal) entry.get("maxWeight");
            if (ws.getWeightKg().compareTo(currentMaxW) > 0) {
                entry.put("maxWeight", ws.getWeightKg());
            }
        }
        return new ArrayList<>(bySession.values());
    }
}
