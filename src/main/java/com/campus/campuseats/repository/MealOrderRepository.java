package com.campus.campuseats.repository;

import com.campus.campuseats.entity.MealOrder;
import com.campus.campuseats.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface MealOrderRepository extends JpaRepository<MealOrder, Long> {

    List<MealOrder> findByStudentIdOrderByOrderTimeDesc(Long studentId);

    List<MealOrder> findByCanteenIdAndOrderTimeBetweenOrderByOrderTimeAsc(
            Long canteenId, LocalDateTime from, LocalDateTime to);

    /**
     * Highest token number given out today in this canteen.
     * The next order gets max + 1. Returns null when no order exists yet today.
     */
    @Query("SELECT MAX(o.tokenNumber) FROM MealOrder o " +
           "WHERE o.canteen.id = :canteenId AND o.orderTime >= :dayStart AND o.orderTime < :dayEnd")
    Integer findMaxTokenToday(@Param("canteenId") Long canteenId,
                              @Param("dayStart") LocalDateTime dayStart,
                              @Param("dayEnd") LocalDateTime dayEnd);

    /** All orders placed today (any canteen) — used by the admin stats endpoint. */
    List<MealOrder> findByOrderTimeBetween(LocalDateTime from, LocalDateTime to);

    long countByStatus(OrderStatus status);
}
