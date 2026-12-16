package com.hevytracker.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "workout_sets")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WorkoutSet {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    @JsonIgnore
    private WorkoutSession session;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "exercise_id", nullable = false)
    private Exercise exercise;

    @Column(name = "set_order", nullable = false)
    private Integer setOrder;

    @Column(name = "set_type", nullable = false, length = 20)
    private String setType; // WARMUP, NORMAL, DROP, FAILURE

    @Column(name = "weight_kg", nullable = false, precision = 6, scale = 2)
    private BigDecimal weightKg;

    @Column(nullable = false)
    private Integer reps;

    @Column(precision = 3, scale = 1)
    private BigDecimal rpe;

    @Column(name = "estimated_1rm", precision = 6, scale = 2)
    private BigDecimal estimated1rm;

    @Column(name = "is_pr", nullable = false)
    private Boolean isPr = false;

    @Column(nullable = false)
    private Boolean completed = true;
}
