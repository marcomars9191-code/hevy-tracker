package com.hevytracker.repository;

import com.hevytracker.entity.Exercise;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ExerciseRepository extends JpaRepository<Exercise, Long> {
    List<Exercise> findByMuscleGroupIgnoreCase(String muscleGroup);
    List<Exercise> findByNameContainingIgnoreCase(String keyword);
    List<Exercise> findByMuscleGroupIgnoreCaseAndNameContainingIgnoreCase(String muscleGroup, String keyword);
    boolean existsByNameIgnoreCase(String name);
}
