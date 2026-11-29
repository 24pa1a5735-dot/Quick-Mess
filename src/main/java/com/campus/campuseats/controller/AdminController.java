package com.campus.campuseats.controller;

import com.campus.campuseats.dto.AdminStatsDto.AdminStatsResponse;
import com.campus.campuseats.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Admin dashboard — ADMIN role only (enforced in SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    /** Today's orders, revenue, commission earned and top-selling items. */
    @GetMapping("/stats")
    public ResponseEntity<AdminStatsResponse> stats() {
        return ResponseEntity.ok(adminService.todaysStats());
    }
}
