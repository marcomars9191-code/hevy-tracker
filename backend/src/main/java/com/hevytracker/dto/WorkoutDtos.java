package com.hevytracker.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class WorkoutDtos {

    @Data
    public static class CreateExerciseRequest {
        @NotBlank
        private String name;
        @NotBlank
        private String muscleGroup;
        @NotBlank
        private String equipment;
        private String notes;
    }

    @Data
    public static class RoutineExerciseDto {
        @NotNull
        private Long exerciseId;
        private Integer orderIndex;
        @NotNull
        private Integer targetSets;
        private String targetReps;
        private Integer restSeconds = 90;
    }

    @Data
    public static class CreateRoutineRequest {
        @NotBlank
        private String name;
        private String description;
        @NotNull
        private List<RoutineExerciseDto> exercises;
    }

    @Data
    public static class WorkoutSetRequest {
        @NotNull
        private Long exerciseId;
        @NotNull
        private Integer setOrder;
        private String setType = "NORMAL";
        @NotNull
        private BigDecimal weightKg;
        @NotNull
        private Integer reps;
        private BigDecimal rpe;
        private Boolean completed = true;
    }

    @Data
    public static class CreateWorkoutRequest {
        private Long routineId;
        @NotBlank
        private String name;
        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private Integer durationSeconds;
        private String notes;
        @NotNull
        private List<WorkoutSetRequest> sets;
    }

    @Data
    public static class StatsResponse {
        private long totalWorkouts;
        private BigDecimal totalVolumeKg;
        private long totalPrs;
        private List<DailyVolumePoint> volumeTrend;
    }

    @Data
    public static class DailyVolumePoint {
        private String date;
        private String workoutName;
        private BigDecimal volume;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MuscleVolumeItem {
        private String muscleGroup;
        private String label;
        private int workingSets;
        private double weeklyAvgSets;
        private BigDecimal totalVolumeKg;
        private String status; // LOW, MAINTENANCE, OPTIMAL, HIGH
        private String recommendedRange;
        private String advice;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WeeklyMuscleVolumeResponse {
        private int days;
        private int totalWorkingSets;
        private double weeklyAvgTotalSets;
        private String overallAdvice;
        private List<MuscleVolumeItem> muscles;
    }
}
