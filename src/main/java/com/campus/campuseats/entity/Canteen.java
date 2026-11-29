package com.campus.campuseats.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalTime;

/**
 * A canteen (food outlet) on campus. Each canteen has its own menu
 * and its own daily token-number sequence for orders.
 */
@Entity
@Table(name = "canteens")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Canteen {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    /** Where it is on campus, e.g. "Near CSE Block". */
    private String location;

    private LocalTime openingTime;

    private LocalTime closingTime;

    /** Inactive canteens are hidden from students. */
    private boolean active = true;
}
