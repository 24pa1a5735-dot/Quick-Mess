package com.campus.campuseats.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * A meal plan a student can buy, e.g. "Monthly Veg Pass — ₹1,999,
 * 30 days, 30 meals". Buying a plan creates a Subscription.
 */
@Entity
@Table(name = "subscription_plans")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SubscriptionPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    /** How many days the plan stays valid after purchase. */
    @Column(nullable = false)
    private int durationDays;

    /** How many meals the plan covers in total. */
    @Column(nullable = false)
    private int mealsIncluded;
}
