package com.hevytracker.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class BackupDtos {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BackupPayload {
        @Builder.Default
        private String version = "1.0";
        private LocalDateTime exportedAt;
        @Builder.Default
        private List<ExerciseBackup> exercises = new ArrayList<>();
        @Builder.Default
        private List<RoutineBackup> routines = new ArrayList<>();
        @Builder.Default
        private List<WorkoutBackup> workouts = new ArrayList<>();
        @Builder.Default
        private List<BodyMetricBackup> bodyMetrics = new ArrayList<>();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExerciseBackup {
        private String name;
        private String muscleGroup;
        private String equipment;
        private Boolean isCustom;
        private String notes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoutineBackup {
        private String name;
        private String description;
        private LocalDateTime createdAt;
        @Builder.Default
        private List<RoutineExerciseBackup> exercises = new ArrayList<>();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RoutineExerciseBackup {
        private String exerciseName;
        private String muscleGroup;
        private String equipment;
        private Integer orderIndex;
        private Integer targetSets;
        private String targetReps;
        private Integer restSeconds;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WorkoutBackup {
        private String name;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private Integer durationSeconds;
        private BigDecimal totalVolume;
        private String notes;
        @Builder.Default
        private List<WorkoutSetBackup> sets = new ArrayList<>();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WorkoutSetBackup {
        private String exerciseName;
        private String muscleGroup;
        private String equipment;
        private Integer setOrder;
        private String setType;
        private BigDecimal weightKg;
        private Integer reps;
        private BigDecimal rpe;
        private BigDecimal estimated1rm;
        private Boolean isPr;
        private Boolean completed;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BodyMetricBackup {
        private LocalDate recordDate;
        private BigDecimal weightKg;
        private BigDecimal bodyFatPct;
        private String notes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ImportSummary {
        private String mode;
        private int exercisesImported;
        private int routinesImported;
        private int workoutsImported;
        private int bodyMetricsImported;
    }
}
