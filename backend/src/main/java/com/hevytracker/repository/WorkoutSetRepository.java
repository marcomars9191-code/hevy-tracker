package com.hevytracker.repository;

import com.hevytracker.entity.WorkoutSet;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface WorkoutSetRepository extends JpaRepository<WorkoutSet, Long> {
    @Query("SELECT MAX(ws.estimated1rm) FROM WorkoutSet ws WHERE ws.exercise.id = :exerciseId AND ws.completed = true")
    Optional<BigDecimal> findMaxEstimated1rmByExerciseId(@Param("exerciseId") Long exerciseId);

    @Query("SELECT ws FROM WorkoutSet ws WHERE ws.exercise.id = :exerciseId AND ws.session.id = (" +
           "SELECT s.id FROM WorkoutSession s JOIN s.sets st WHERE st.exercise.id = :exerciseId ORDER BY s.startTime DESC LIMIT 1" +
           ") ORDER BY ws.setOrder ASC")
    List<WorkoutSet> findLastSessionSetsByExerciseId(@Param("exerciseId") Long exerciseId);

    @Query("SELECT ws FROM WorkoutSet ws WHERE ws.exercise.id = :exerciseId AND ws.completed = true ORDER BY ws.session.startTime ASC")
    List<WorkoutSet> findAllCompletedByExerciseIdOrderByDate(@Param("exerciseId") Long exerciseId);
}
