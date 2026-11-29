package com.campus.campuseats.controller;

import com.campus.campuseats.dto.CanteenDto.CanteenResponse;
import com.campus.campuseats.dto.MenuDto.MenuItemResponse;
import com.campus.campuseats.service.CanteenService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Read-only canteen + menu endpoints (any logged-in user). */
@RestController
@RequestMapping("/api/canteens")
public class CanteenController {

    private final CanteenService canteenService;

    public CanteenController(CanteenService canteenService) {
        this.canteenService = canteenService;
    }

    /** All canteens currently open for orders. */
    @GetMapping
    public ResponseEntity<List<CanteenResponse>> listCanteens() {
        return ResponseEntity.ok(canteenService.listActiveCanteens());
    }

    /** Full menu of one canteen. */
    @GetMapping("/{id}/menu")
    public ResponseEntity<List<MenuItemResponse>> getMenu(@PathVariable Long id) {
        return ResponseEntity.ok(canteenService.listMenu(id));
    }
}
