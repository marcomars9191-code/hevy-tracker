package com.hevytracker.repository;

import com.hevytracker.entity.WorkoutRoutine;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WorkoutRoutineRepository extends JpaRepository<WorkoutRoutine, Long> {
    List<WorkoutRoutine> findAllByOrderByCreatedAtDesc();
}
