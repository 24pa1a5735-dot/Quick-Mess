package com.campus.campuseats.repository;

import com.campus.campuseats.entity.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    List<Subscription> findByStudentIdOrderByStartDateDesc(Long studentId);

    /**
     * The student's currently usable subscription, if any:
     * active, not expired, and meals still remaining.
     */
    Optional<Subscription> findFirstByStudentIdAndActiveTrueAndEndDateGreaterThanEqualAndMealsRemainingGreaterThan(
            Long studentId, LocalDate today, int mealsRemaining);
}
