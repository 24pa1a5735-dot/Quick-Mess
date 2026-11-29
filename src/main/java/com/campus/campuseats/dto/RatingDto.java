package com.campus.campuseats.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

/** DTOs for order ratings. */
public class RatingDto {

    public record RatingRequest(
            @NotNull @Min(1) @Max(5) int stars,
            String comment) {
    }

    public record RatingResponse(
            Long id,
            Long orderId,
            int stars,
            String comment,
            LocalDateTime createdAt) {
    }
}
