package com.hevytracker.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "exercises")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Exercise {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(name = "muscle_group", nullable = false, length = 50)
    private String muscleGroup; // CHEST, BACK, SHOULDERS, LEGS, ARMS, CORE

    @Column(nullable = false, length = 50)
    private String equipment; // BARBELL, DUMBBELL, CABLE, MACHINE, BODYWEIGHT

    @Column(name = "is_custom", nullable = false)
    private Boolean isCustom = false;

    @Column(columnDefinition = "TEXT")
    private String notes;
}
