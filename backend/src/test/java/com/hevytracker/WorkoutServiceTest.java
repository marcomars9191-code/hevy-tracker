package com.hevytracker;

import com.hevytracker.dto.BackupDtos.*;
import com.hevytracker.dto.WorkoutDtos.*;
import com.hevytracker.entity.Exercise;
import com.hevytracker.entity.WorkoutSession;
import com.hevytracker.repository.ExerciseRepository;
import com.hevytracker.service.DataTransferService;
import com.hevytracker.service.WorkoutService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class WorkoutServiceTest {

    @Autowired
    private WorkoutService workoutService;

    @Autowired
    private DataTransferService dataTransferService;

    @Autowired
    private ExerciseRepository exerciseRepository;

    @Test
    void testEstimated1RMFormula() {
        BigDecimal est = workoutService.calculateEstimated1RM(new BigDecimal("100.0"), 10);
        assertEquals(new BigDecimal("133.33"), est);

        BigDecimal single = workoutService.calculateEstimated1RM(new BigDecimal("85.0"), 1);
        assertEquals(new BigDecimal("85.00"), single);
    }

    @Test
    void testCompleteWorkoutAndPrDetection() {
        Exercise bench = exerciseRepository.findByNameContainingIgnoreCase("杠铃平板卧推").get(0);

        CreateWorkoutRequest req = new CreateWorkoutRequest();
        req.setName("卧推突破测试");
        req.setDurationSeconds(1800);

        WorkoutSetRequest prSet = new WorkoutSetRequest();
        prSet.setExerciseId(bench.getId());
        prSet.setSetOrder(1);
        prSet.setSetType("NORMAL");
        prSet.setWeightKg(new BigDecimal("80.0"));
        prSet.setReps(8);
        prSet.setCompleted(true);

        req.setSets(List.of(prSet));
        WorkoutSession saved = workoutService.completeWorkout(req);

        assertEquals(new BigDecimal("640.00"), saved.getTotalVolume());
        assertTrue(saved.getSets().get(0).getIsPr(), "Should flag new 1RM record as PR");
    }

    @Test
    void testWeeklyMuscleVolumeExcludesWarmupAndClassifiesStatus() {
        // 种子数据中：近 7 天包含 2 次训练（拉日 7 组背部正式组 + 推日 1 组热身卧推 + 4 组胸部正式组 + 1 组肩部正式组）
        WeeklyMuscleVolumeResponse resp = workoutService.getWeeklyMuscleVolume(7);
        assertEquals(7, resp.getDays());
        assertEquals(6, resp.getMuscles().size(), "Must always return all 6 canonical muscle groups");
        assertEquals(12, resp.getTotalWorkingSets(), "Warmup set should be excluded from working sets");

        MuscleVolumeItem chest = resp.getMuscles().stream()
                .filter(m -> "CHEST".equals(m.getMuscleGroup())).findFirst().orElseThrow();
        assertEquals(4, chest.getWorkingSets());
        assertEquals("LOW", chest.getStatus());

        MuscleVolumeItem back = resp.getMuscles().stream()
                .filter(m -> "BACK".equals(m.getMuscleGroup())).findFirst().orElseThrow();
        assertEquals(7, back.getWorkingSets());
        assertEquals("MAINTENANCE", back.getStatus());

        MuscleVolumeItem legs = resp.getMuscles().stream()
                .filter(m -> "LEGS".equals(m.getMuscleGroup())).findFirst().orElseThrow();
        assertEquals(0, legs.getWorkingSets());
        assertEquals("LOW", legs.getStatus());
        assertNotNull(resp.getOverallAdvice());
    }

    @Test
    void testJsonExportCsvExportAndMergeRestore() {
        BackupPayload snapshot = dataTransferService.exportJsonBackup();
        assertNotNull(snapshot);
        assertFalse(snapshot.getExercises().isEmpty());
        assertFalse(snapshot.getRoutines().isEmpty());
        assertFalse(snapshot.getWorkouts().isEmpty());

        String csv = dataTransferService.exportWorkoutsCsv();
        assertTrue(csv.startsWith("\uFEFF训练日期,训练名称"), "CSV should include UTF-8 BOM and header");
        assertTrue(csv.contains("杠铃平板卧推"));

        BackupPayload externalBackup = BackupPayload.builder()
                .version("1.0")
                .exportedAt(LocalDateTime.now())
                .exercises(List.of(ExerciseBackup.builder()
                        .name("哑铃飞鸟（备份恢复测试）")
                        .muscleGroup("CHEST")
                        .equipment("DUMBBELL")
                        .isCustom(true)
                        .build()))
                .routines(List.of(RoutineBackup.builder()
                        .name("导入新分化模板")
                        .description("从外部 JSON 恢复")
                        .exercises(List.of(RoutineExerciseBackup.builder()
                                .exerciseName("哑铃飞鸟（备份恢复测试）")
                                .muscleGroup("CHEST")
                                .equipment("DUMBBELL")
                                .targetSets(3)
                                .targetReps("12-15")
                                .restSeconds(60)
                                .build()))
                        .build()))
                .workouts(List.of(WorkoutBackup.builder()
                        .name("外部导入训练记录")
                        .startTime(LocalDateTime.now().minusDays(1))
                        .durationSeconds(2400)
                        .sets(List.of(WorkoutSetBackup.builder()
                                .exerciseName("哑铃飞鸟（备份恢复测试）")
                                .muscleGroup("CHEST")
                                .equipment("DUMBBELL")
                                .setOrder(1)
                                .setType("NORMAL")
                                .weightKg(new BigDecimal("14.0"))
                                .reps(12)
                                .completed(true)
                                .build()))
                        .build()))
                .build();

        ImportSummary summary = dataTransferService.importJsonBackup(externalBackup, "MERGE");
        assertEquals("MERGE", summary.getMode());
        assertEquals(1, summary.getExercisesImported());
        assertEquals(1, summary.getRoutinesImported());
        assertEquals(1, summary.getWorkoutsImported());

        ImportSummary duplicateRun = dataTransferService.importJsonBackup(externalBackup, "MERGE");
        assertEquals(0, duplicateRun.getExercisesImported());
        assertEquals(0, duplicateRun.getRoutinesImported());
        assertEquals(0, duplicateRun.getWorkoutsImported());
    }
}
