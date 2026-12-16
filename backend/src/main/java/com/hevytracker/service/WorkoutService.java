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
