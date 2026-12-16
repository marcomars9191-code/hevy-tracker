package com.hevytracker.config;

import com.hevytracker.dto.WorkoutDtos.*;
import com.hevytracker.entity.*;
import com.hevytracker.repository.*;
import com.hevytracker.service.WorkoutService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final ExerciseRepository exerciseRepository;
    private final WorkoutRoutineRepository routineRepository;
    private final BodyMetricRepository bodyMetricRepository;
    private final WorkoutService workoutService;

    @Override
    public void run(String... args) {
        if (exerciseRepository.count() > 0) return;

        Exercise benchPress = exerciseRepository.save(Exercise.builder().name("杠铃平板卧推").muscleGroup("CHEST").equipment("BARBELL").isCustom(false).notes("肩胛骨后缩下沉，控制离心").build());
        Exercise inclineDbPress = exerciseRepository.save(Exercise.builder().name("上斜哑铃卧推").muscleGroup("CHEST").equipment("DUMBBELL").isCustom(false).notes("30度上斜凳，侧重上胸").build());
        Exercise cableFly = exerciseRepository.save(Exercise.builder().name("龙门架绳索夹胸").muscleGroup("CHEST").equipment("CABLE").isCustom(false).notes("顶峰收缩1秒").build());

        Exercise chestSupportedRow = exerciseRepository.save(Exercise.builder().name("上斜凳胸部支撑划船").muscleGroup("BACK").equipment("DUMBBELL").isCustom(false).notes("减少下背代偿，专注中下斜方与背阔").build());
        Exercise seatedCableRow = exerciseRepository.save(Exercise.builder().name("坐姿绳索划船").muscleGroup("BACK").equipment("CABLE").isCustom(false).notes("保持胸椎挺直，肘部贴近躯干").build());
        Exercise singleArmPulldown = exerciseRepository.save(Exercise.builder().name("单臂高位下拉").muscleGroup("BACK").equipment("CABLE").isCustom(false).notes("改善左右两侧肩胛活动度不对称").build());
        Exercise pullUp = exerciseRepository.save(Exercise.builder().name("引体向上").muscleGroup("BACK").equipment("BODYWEIGHT").isCustom(false).build());

        Exercise ohp = exerciseRepository.save(Exercise.builder().name("站姿杠铃推举").muscleGroup("SHOULDERS").equipment("BARBELL").isCustom(false).build());
        Exercise lateralRaise = exerciseRepository.save(Exercise.builder().name("哑铃侧平举").muscleGroup("SHOULDERS").equipment("DUMBBELL").isCustom(false).notes("微屈肘，肩胛平面抬起").build());
        Exercise facePull = exerciseRepository.save(Exercise.builder().name("绳索面拉").muscleGroup("SHOULDERS").equipment("CABLE").isCustom(false).notes("强化三角肌后束与肩袖肌群").build());

        Exercise squat = exerciseRepository.save(Exercise.builder().name("杠铃深蹲").muscleGroup("LEGS").equipment("BARBELL").isCustom(false).build());
        Exercise rdl = exerciseRepository.save(Exercise.builder().name("罗马尼亚硬拉 (RDL)").muscleGroup("LEGS").equipment("BARBELL").isCustom(false).build());
        Exercise legExtension = exerciseRepository.save(Exercise.builder().name("坐姿腿屈伸").muscleGroup("LEGS").equipment("MACHINE").isCustom(false).build());

        Exercise barbellCurl = exerciseRepository.save(Exercise.builder().name("杠铃弯举").muscleGroup("ARMS").equipment("BARBELL").isCustom(false).build());
        Exercise tricepPushdown = exerciseRepository.save(Exercise.builder().name("绳索下压").muscleGroup("ARMS").equipment("CABLE").isCustom(false).build());
        Exercise hangingLegRaise = exerciseRepository.save(Exercise.builder().name("悬垂举腿").muscleGroup("CORE").equipment("BODYWEIGHT").isCustom(false).build());

        // 预设推拉分化模板
        CreateRoutineRequest pullRoutine = new CreateRoutineRequest();
        pullRoutine.setName("拉日 · 背部与后束强化 (Pull)");
        pullRoutine.setDescription("胸部支撑划船 + 单臂下拉纠正两侧发力均衡");
        RoutineExerciseDto r1 = new RoutineExerciseDto(); r1.setExerciseId(chestSupportedRow.getId()); r1.setTargetSets(4); r1.setTargetReps("8-12"); r1.setRestSeconds(90);
        RoutineExerciseDto r2 = new RoutineExerciseDto(); r2.setExerciseId(singleArmPulldown.getId()); r2.setTargetSets(3); r2.setTargetReps("10-12"); r2.setRestSeconds(75);
        RoutineExerciseDto r3 = new RoutineExerciseDto(); r3.setExerciseId(seatedCableRow.getId()); r3.setTargetSets(3); r3.setTargetReps("10-12"); r3.setRestSeconds(90);
        RoutineExerciseDto r4 = new RoutineExerciseDto(); r4.setExerciseId(facePull.getId()); r4.setTargetSets(3); r4.setTargetReps("12-15"); r4.setRestSeconds(60);
        pullRoutine.setExercises(List.of(r1, r2, r3, r4));
        WorkoutRoutine savedPull = workoutService.createRoutine(pullRoutine);

        CreateRoutineRequest pushRoutine = new CreateRoutineRequest();
        pushRoutine.setName("推日 · 胸肩三头肌肥大 (Push)");
        pushRoutine.setDescription("复合推举为主，中等次数容量积累");
        RoutineExerciseDto p1 = new RoutineExerciseDto(); p1.setExerciseId(benchPress.getId()); p1.setTargetSets(4); p1.setTargetReps("6-10"); p1.setRestSeconds(120);
        RoutineExerciseDto p2 = new RoutineExerciseDto(); p2.setExerciseId(inclineDbPress.getId()); p2.setTargetSets(3); p2.setTargetReps("8-12"); p2.setRestSeconds(90);
        RoutineExerciseDto p3 = new RoutineExerciseDto(); p3.setExerciseId(lateralRaise.getId()); p3.setTargetSets(4); p3.setTargetReps("12-15"); p3.setRestSeconds(60);
        RoutineExerciseDto p4 = new RoutineExerciseDto(); p4.setExerciseId(tricepPushdown.getId()); p4.setTargetSets(3); p4.setTargetReps("10-12"); p4.setRestSeconds(60);
        pushRoutine.setExercises(List.of(p1, p2, p3, p4));
        workoutService.createRoutine(pushRoutine);

        // 预设两条历史训练记录以便首屏图表与 PREVIOUS 列直接生效
        CreateWorkoutRequest pastSession1 = new CreateWorkoutRequest();
        pastSession1.setRoutineId(savedPull.getId());
        pastSession1.setName("拉日 · 背部与后束强化 (Pull)");
        pastSession1.setStartTime(LocalDateTime.now().minusDays(4));
        pastSession1.setEndTime(LocalDateTime.now().minusDays(4).plusMinutes(52));
        pastSession1.setDurationSeconds(3120);
        pastSession1.setSets(List.of(
                buildSetReq(chestSupportedRow.getId(), 1, "NORMAL", "16.0", 12, "8.0"),
                buildSetReq(chestSupportedRow.getId(), 2, "NORMAL", "18.0", 10, "8.5"),
                buildSetReq(chestSupportedRow.getId(), 3, "NORMAL", "18.0", 9, "9.0"),
                buildSetReq(singleArmPulldown.getId(), 1, "NORMAL", "25.0", 12, "8.0"),
                buildSetReq(singleArmPulldown.getId(), 2, "NORMAL", "25.0", 11, "8.5"),
                buildSetReq(seatedCableRow.getId(), 1, "NORMAL", "40.0", 12, "8.0"),
                buildSetReq(seatedCableRow.getId(), 2, "NORMAL", "45.0", 10, "8.5")
        ));
        workoutService.completeWorkout(pastSession1);

        CreateWorkoutRequest pastSession2 = new CreateWorkoutRequest();
        pastSession2.setName("推日 · 胸肩三头肌肥大 (Push)");
        pastSession2.setStartTime(LocalDateTime.now().minusDays(2));
        pastSession2.setEndTime(LocalDateTime.now().minusDays(2).plusMinutes(48));
        pastSession2.setDurationSeconds(2880);
        pastSession2.setSets(List.of(
                buildSetReq(benchPress.getId(), 1, "WARMUP", "40.0", 10, "6.0"),
                buildSetReq(benchPress.getId(), 2, "NORMAL", "60.0", 8, "8.0"),
                buildSetReq(benchPress.getId(), 3, "NORMAL", "62.5", 7, "8.5"),
                buildSetReq(inclineDbPress.getId(), 1, "NORMAL", "18.0", 10, "8.0"),
                buildSetReq(inclineDbPress.getId(), 2, "NORMAL", "18.0", 9, "8.5"),
                buildSetReq(lateralRaise.getId(), 1, "NORMAL", "8.0", 15, "8.5")
        ));
        workoutService.completeWorkout(pastSession2);

        // 预设体重增肌记录
        bodyMetricRepository.save(BodyMetric.builder().recordDate(LocalDate.now().minusDays(14)).weightKg(new BigDecimal("54.2")).notes("增肌期起点").build());
        bodyMetricRepository.save(BodyMetric.builder().recordDate(LocalDate.now().minusDays(7)).weightKg(new BigDecimal("54.8")).notes("练后全脂奶+乳清蛋白补充").build());
        bodyMetricRepository.save(BodyMetric.builder().recordDate(LocalDate.now()).weightKg(new BigDecimal("55.3")).notes("状态稳定，训练容量稳步提升").build());
    }

    private WorkoutSetRequest buildSetReq(Long exId, int order, String type, String weight, int reps, String rpe) {
        WorkoutSetRequest r = new WorkoutSetRequest();
        r.setExerciseId(exId);
        r.setSetOrder(order);
        r.setSetType(type);
        r.setWeightKg(new BigDecimal(weight));
        r.setReps(reps);
        r.setRpe(new BigDecimal(rpe));
        r.setCompleted(true);
        return r;
    }
}
