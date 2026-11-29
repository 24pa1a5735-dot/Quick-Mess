package com.campus.campuseats.dto;

import java.math.BigDecimal;
import java.util.List;

/** DTO for GET /api/admin/stats — today's numbers for the admin dashboard. */
public class AdminStatsDto {

    public record TopItem(String name, long quantity) {
    }

    public record AdminStatsResponse(
            long totalOrdersToday,
            long pickedUpToday,
            long cancelledToday,
            /** Food revenue today (excludes platform fees). */
            BigDecimal revenueToday,
            /** 10% commission earned today — CampusEats' income. */
            BigDecimal commissionToday,
            List<TopItem> topItems) {
    }
}
