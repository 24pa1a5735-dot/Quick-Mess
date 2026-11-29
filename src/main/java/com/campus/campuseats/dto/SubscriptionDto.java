package com.campus.campuseats.dto;

import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

/** DTOs for meal subscription plans and purchases. */
public class SubscriptionDto {

    public record SubscriptionPlanResponse(
            Long id,
            String name,
            BigDecimal price,
            int durationDays,
            int mealsIncluded) {
    }

    public record BuySubscriptionRequest(@NotNull Long planId) {
    }

    public record SubscriptionResponse(
            Long id,
            String planName,
            LocalDate startDate,
            LocalDate endDate,
            int mealsRemaining,
            boolean active) {
    }
}
