package com.campus.campuseats.dto;

import java.time.LocalTime;

/** DTOs for canteens (read-only for students; no create endpoint in v1). */
public class CanteenDto {

    public record CanteenResponse(
            Long id,
            String name,
            String location,
            LocalTime openingTime,
            LocalTime closingTime,
            boolean active) {
    }
}
