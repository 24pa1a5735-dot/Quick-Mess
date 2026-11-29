package com.campus.campuseats.controller;

import com.campus.campuseats.dto.MenuDto.AvailabilityRequest;
import com.campus.campuseats.dto.MenuDto.MenuItemRequest;
import com.campus.campuseats.dto.MenuDto.MenuItemResponse;
import com.campus.campuseats.service.CanteenService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Menu management — CANTEEN_STAFF only (enforced in SecurityConfig). */
@RestController
@RequestMapping("/api/menu")
public class MenuController {

    private final CanteenService canteenService;

    public MenuController(CanteenService canteenService) {
        this.canteenService = canteenService;
    }

    /** Add a new dish to a canteen's menu. */
    @PostMapping
    public ResponseEntity<MenuItemResponse> addMenuItem(@Valid @RequestBody MenuItemRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(canteenService.addMenuItem(req));
    }

    /** Switch a dish on/off (sold out, back in stock ...). */
    @PatchMapping("/{id}/availability")
    public ResponseEntity<MenuItemResponse> setAvailability(
            @PathVariable Long id, @Valid @RequestBody AvailabilityRequest req) {
        return ResponseEntity.ok(canteenService.setAvailability(id, req));
    }

    /** Remove a dish from the menu. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMenuItem(@PathVariable Long id) {
        canteenService.deleteMenuItem(id);
        return ResponseEntity.noContent().build();
    }
}
