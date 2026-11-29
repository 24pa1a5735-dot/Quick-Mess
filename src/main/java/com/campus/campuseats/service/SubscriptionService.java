package com.campus.campuseats.service;

import com.campus.campuseats.dto.SubscriptionDto.BuySubscriptionRequest;
import com.campus.campuseats.dto.SubscriptionDto.SubscriptionPlanResponse;
import com.campus.campuseats.dto.SubscriptionDto.SubscriptionResponse;
import com.campus.campuseats.entity.Subscription;
import com.campus.campuseats.entity.SubscriptionPlan;
import com.campus.campuseats.entity.User;
import com.campus.campuseats.exception.ApiException;
import com.campus.campuseats.repository.SubscriptionPlanRepository;
import com.campus.campuseats.repository.SubscriptionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/** Meal subscription plans: list them, buy one with wallet money, view mine. */
@Service
public class SubscriptionService {

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final WalletService walletService;

    public SubscriptionService(SubscriptionPlanRepository planRepository,
                               SubscriptionRepository subscriptionRepository,
                               WalletService walletService) {
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.walletService = walletService;
    }

    public List<SubscriptionPlanResponse> listPlans() {
        return planRepository.findAll().stream()
                .map(p -> new SubscriptionPlanResponse(
                        p.getId(), p.getName(), p.getPrice(), p.getDurationDays(), p.getMealsIncluded()))
                .toList();
    }

    /** Buy a plan: pay from the wallet, then the plan becomes active today. */
    @Transactional
    public SubscriptionResponse buy(User student, BuySubscriptionRequest req) {
        SubscriptionPlan plan = planRepository.findById(req.planId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Plan not found"));
        walletService.debit(student, plan.getPrice(),
                "Subscription purchase: " + plan.getName());

        LocalDate today = LocalDate.now();
        Subscription sub = new Subscription();
        sub.setStudent(student);
        sub.setPlan(plan);
        sub.setStartDate(today);
        sub.setEndDate(today.plusDays(plan.getDurationDays()));
        sub.setMealsRemaining(plan.getMealsIncluded());
        sub.setActive(true);
        sub = subscriptionRepository.save(sub);
        return toDto(sub);
    }

    @Transactional(readOnly = true)
    public List<SubscriptionResponse> mySubscriptions(User student) {
        return subscriptionRepository.findByStudentIdOrderByStartDateDesc(student.getId()).stream()
                .map(this::toDto)
                .toList();
    }

    /** The student's currently usable subscription, if one exists. */
    public Subscription findUsableSubscription(User student) {
        return subscriptionRepository
                .findFirstByStudentIdAndActiveTrueAndEndDateGreaterThanEqualAndMealsRemainingGreaterThan(
                        student.getId(), LocalDate.now(), 0)
                .orElse(null);
    }

    private SubscriptionResponse toDto(Subscription s) {
        return new SubscriptionResponse(s.getId(), s.getPlan().getName(),
                s.getStartDate(), s.getEndDate(), s.getMealsRemaining(), s.isActive());
    }
}
