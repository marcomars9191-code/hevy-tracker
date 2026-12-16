package com.hevytracker;

import com.hevytracker.dto.WorkoutDtos.*;
import com.hevytracker.entity.Exercise;
import com.hevytracker.entity.WorkoutSession;
import com.hevytracker.repository.ExerciseRepository;
import com.hevytracker.service.WorkoutService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class WorkoutServiceTest {

    @Autowired
    private WorkoutService workoutService;

    @Autowired
    private ExerciseRepository exerciseRepository;

    @Test
    void testEstimated1RMFormula() {
        // 100kg x 10 reps => 100 * (1 + 10/30) = 133.33
        BigDecimal est = workoutService.calculateEstimated1RM(new BigDecimal("100.0"), 10);
        assertEquals(new BigDecimal("133.33"), est);

        // 1 rep => exact weight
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
        prSet.setReps(8); // 1RM = 101.33 > historical 77.08
        prSet.setCompleted(true);

        req.setSets(List.of(prSet));
        WorkoutSession saved = workoutService.completeWorkout(req);

        assertEquals(new BigDecimal("640.00"), saved.getTotalVolume());
        assertTrue(saved.getSets().get(0).getIsPr(), "Should flag new 1RM record as PR");
    }
}
