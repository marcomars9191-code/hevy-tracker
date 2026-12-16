package com.hevytracker.repository;

import com.hevytracker.entity.BodyMetric;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BodyMetricRepository extends JpaRepository<BodyMetric, Long> {
    List<BodyMetric> findAllByOrderByRecordDateAsc();
    Optional<BodyMetric> findByRecordDate(LocalDate recordDate);
}
