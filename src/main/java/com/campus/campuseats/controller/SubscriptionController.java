package com.campus.campuseats.controller;

import com.campus.campuseats.dto.SubscriptionDto.BuySubscriptionRequest;
import com.campus.campuseats.dto.SubscriptionDto.SubscriptionPlanResponse;
import com.campus.campuseats.dto.SubscriptionDto.SubscriptionResponse;
import com.campus.campuseats.service.CurrentUserProvider;
import com.campus.campuseats.service.SubscriptionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Meal subscription plans: browse, buy with wallet money, view mine. */
@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;
    private final CurrentUserProvider currentUser;

    public SubscriptionController(SubscriptionService subscriptionService,
                                  CurrentUserProvider currentUser) {
        this.subscriptionService = subscriptionService;
        this.currentUser = currentUser;
    }

    @GetMapping("/plans")
    public ResponseEntity<List<SubscriptionPlanResponse>> listPlans() {
        return ResponseEntity.ok(subscriptionService.listPlans());
    }

    @PostMapping("/buy")
    public ResponseEntity<SubscriptionResponse> buy(@Valid @RequestBody BuySubscriptionRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(subscriptionService.buy(currentUser.get(), req));
    }

    @GetMapping("/my")
    public ResponseEntity<List<SubscriptionResponse>> mySubscriptions() {
        return ResponseEntity.ok(subscriptionService.mySubscriptions(currentUser.get()));
    }
}
