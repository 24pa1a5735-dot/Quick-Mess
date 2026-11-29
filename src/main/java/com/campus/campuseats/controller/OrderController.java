package com.campus.campuseats.controller;

import com.campus.campuseats.dto.OrderDto.OrderResponse;
import com.campus.campuseats.dto.OrderDto.PlaceOrderRequest;
import com.campus.campuseats.dto.OrderDto.UpdateStatusRequest;
import com.campus.campuseats.dto.RatingDto.RatingRequest;
import com.campus.campuseats.dto.RatingDto.RatingResponse;
import com.campus.campuseats.service.CurrentUserProvider;
import com.campus.campuseats.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Orders: students place and view their own; staff manage the queue. */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final CurrentUserProvider currentUser;

    public OrderController(OrderService orderService, CurrentUserProvider currentUser) {
        this.orderService = orderService;
        this.currentUser = currentUser;
    }

    /** Place a pre-order (wallet or one meal credit). */
    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(@Valid @RequestBody PlaceOrderRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.placeOrder(currentUser.get(), req));
    }

    /** My order history, newest first. */
    @GetMapping("/my")
    public ResponseEntity<List<OrderResponse>> myOrders() {
        return ResponseEntity.ok(orderService.myOrders(currentUser.get()));
    }

    /** Staff: today's orders, optionally for one canteen (?canteenId=1). */
    @GetMapping("/canteen")
    public ResponseEntity<List<OrderResponse>> todaysOrders(
            @RequestParam(required = false) Long canteenId) {
        return ResponseEntity.ok(orderService.todaysOrders(canteenId));
    }

    /** Staff: move an order forward (PLACED -> PREPARING -> READY -> PICKED_UP) or cancel it. */
    @PatchMapping("/{id}/status")
    public ResponseEntity<OrderResponse> updateStatus(
            @PathVariable Long id, @Valid @RequestBody UpdateStatusRequest req) {
        return ResponseEntity.ok(orderService.updateStatus(id, req));
    }

    /** Rate an order after picking it up (1-5 stars). */
    @PostMapping("/{id}/rate")
    public ResponseEntity<RatingResponse> rateOrder(
            @PathVariable Long id, @Valid @RequestBody RatingRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.rateOrder(currentUser.get(), id, req));
    }
}
