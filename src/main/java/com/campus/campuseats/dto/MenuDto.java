package com.campus.campuseats.dto;

import com.campus.campuseats.entity.Category;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/** DTOs for menu items. */
public class MenuDto {

    public record MenuItemRequest(
            @NotNull Long canteenId,
            @NotBlank String name,
            String description,
            @NotNull @DecimalMin(value = "0.0", inclusive = false, message = "Price must be positive") BigDecimal price,
            @NotNull Category category,
            @Min(0) int prepTimeMinutes,
            String imageUrl) {
    }

    public record MenuItemResponse(
            Long id,
            Long canteenId,
            String canteenName,
            String name,
            String description,
            BigDecimal price,
            Category category,
            boolean available,
            int prepTimeMinutes,
            String imageUrl) {
    }

    /** Body for PATCH /api/menu/{id}/availability */
    public record AvailabilityRequest(boolean available) {
    }
}
