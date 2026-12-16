package com.hevytracker.controller;

import com.hevytracker.dto.BackupDtos.*;
import com.hevytracker.dto.WorkoutDtos.*;
import com.hevytracker.entity.*;
import com.hevytracker.repository.*;
import com.hevytracker.service.DataTransferService;
import com.hevytracker.service.WorkoutService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class WorkoutController {

    private final ExerciseRepository exerciseRepository;
    private final WorkoutRoutineRepository routineRepository;
    private final WorkoutSessionRepository sessionRepository;
    private final WorkoutSetRepository setRepository;
    private final BodyMetricRepository bodyMetricRepository;
    private final WorkoutService workoutService;
    private final DataTransferService dataTransferService;

    @GetMapping("/exercises")
    public List<Exercise> listExercises(
            @RequestParam(required = false) String muscleGroup,
            @RequestParam(required = false) String keyword) {
        boolean hasGroup = muscleGroup != null && !muscleGroup.isBlank() && !"ALL".equalsIgnoreCase(muscleGroup);
        boolean hasKey = keyword != null && !keyword.isBlank();

        if (hasGroup && hasKey) {
            return exerciseRepository.findByMuscleGroupIgnoreCaseAndNameContainingIgnoreCase(muscleGroup, keyword);
        } else if (hasGroup) {
            return exerciseRepository.findByMuscleGroupIgnoreCase(muscleGroup);
        } else if (hasKey) {
            return exerciseRepository.findByNameContainingIgnoreCase(keyword);
        }
        return exerciseRepository.findAll();
    }

    @PostMapping("/exercises")
    public ResponseEntity<?> createExercise(@Valid @RequestBody CreateExerciseRequest req) {
        if (exerciseRepository.existsByNameIgnoreCase(req.getName())) {
            return ResponseEntity.badRequest().body(Map.of("message", "该动作名称已存在"));
        }
        Exercise ex = Exercise.builder()
                .name(req.getName())
                .muscleGroup(req.getMuscleGroup().toUpperCase())
                .equipment(req.getEquipment().toUpperCase())
                .isCustom(true)
                .notes(req.getNotes())
                .build();
        return ResponseEntity.ok(exerciseRepository.save(ex));
    }

    @GetMapping("/exercises/{id}/last-performance")
    public List<WorkoutSet> getLastPerformance(@PathVariable Long id) {
        return setRepository.findLastSessionSetsByExerciseId(id);
    }

    @GetMapping("/exercises/{id}/progress")
    public List<Map<String, Object>> getExerciseProgress(@PathVariable Long id) {
        return workoutService.getExerciseProgress(id);
    }

    @GetMapping("/routines")
    public List<WorkoutRoutine> listRoutines() {
        return routineRepository.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping("/routines")
    public WorkoutRoutine createRoutine(@Valid @RequestBody CreateRoutineRequest req) {
        return workoutService.createRoutine(req);
    }

    @DeleteMapping("/routines/{id}")
    public ResponseEntity<Void> deleteRoutine(@PathVariable Long id) {
        routineRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/workouts")
    public List<WorkoutSession> listWorkouts() {
        return sessionRepository.findAllByOrderByStartTimeDesc();
    }

    @PostMapping("/workouts")
    public WorkoutSession saveWorkout(@Valid @RequestBody CreateWorkoutRequest req) {
        return workoutService.completeWorkout(req);
    }

    @GetMapping("/workouts/stats")
    public StatsResponse getStats() {
        return workoutService.getStats();
    }

    @GetMapping("/workouts/muscle-volume")
    public WeeklyMuscleVolumeResponse getWeeklyMuscleVolume(
            @RequestParam(defaultValue = "7") int days) {
        return workoutService.getWeeklyMuscleVolume(days);
    }

    @GetMapping("/body-metrics")
    public List<BodyMetric> listBodyMetrics() {
        return bodyMetricRepository.findAllByOrderByRecordDateAsc();
    }

    @PostMapping("/body-metrics")
    public BodyMetric saveBodyMetric(@RequestBody BodyMetric req) {
        return bodyMetricRepository.findByRecordDate(req.getRecordDate())
                .map(existing -> {
                    existing.setWeightKg(req.getWeightKg());
                    existing.setBodyFatPct(req.getBodyFatPct());
                    existing.setNotes(req.getNotes());
                    return bodyMetricRepository.save(existing);
                })
                .orElseGet(() -> bodyMetricRepository.save(req));
    }

    // ==================== 数据备份导出与恢复 ====================

    @GetMapping("/data/export/json")
    public ResponseEntity<BackupPayload> exportJson() {
        String filename = "hevy-tracker-backup-" + LocalDate.now() + ".json";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_JSON)
                .body(dataTransferService.exportJsonBackup());
    }

    @GetMapping("/data/export/csv")
    public ResponseEntity<byte[]> exportCsv() {
        String filename = "hevy-tracker-workouts-" + LocalDate.now() + ".csv";
        byte[] bytes = dataTransferService.exportWorkoutsCsv().getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(bytes);
    }

    @PostMapping("/data/import/json")
    public ResponseEntity<?> importJson(
            @RequestBody BackupPayload payload,
            @RequestParam(defaultValue = "MERGE") String mode) {
        try {
            ImportSummary summary = dataTransferService.importJsonBackup(payload, mode);
            return ResponseEntity.ok(summary);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
