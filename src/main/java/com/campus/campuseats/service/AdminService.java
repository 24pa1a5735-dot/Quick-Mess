package com.campus.campuseats.service;

import com.campus.campuseats.dto.AdminStatsDto.AdminStatsResponse;
import com.campus.campuseats.dto.AdminStatsDto.TopItem;
import com.campus.campuseats.entity.MealOrder;
import com.campus.campuseats.entity.OrderStatus;
import com.campus.campuseats.repository.MealOrderRepository;
import com.campus.campuseats.repository.OrderItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Admin dashboard numbers: today's revenue, commission and best sellers. */
@Service
public class AdminService {

    private final MealOrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;

    public AdminService(MealOrderRepository orderRepository,
                        OrderItemRepository orderItemRepository) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Transactional(readOnly = true)
    public AdminStatsResponse todaysStats() {
        LocalDateTime dayStart = LocalDate.now().atStartOfDay();
        LocalDateTime dayEnd = dayStart.plusDays(1);

        List<MealOrder> today = orderRepository.findByOrderTimeBetween(dayStart, dayEnd);
        long pickedUp = today.stream().filter(o -> o.getStatus() == OrderStatus.PICKED_UP).count();
        long cancelled = today.stream().filter(o -> o.getStatus() == OrderStatus.CANCELLED).count();

        // Cancelled orders earn nothing, so they are excluded from money totals
        BigDecimal revenue = today.stream()
                .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                .map(MealOrder::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal commission = today.stream()
                .filter(o -> o.getStatus() != OrderStatus.CANCELLED)
                .map(MealOrder::getPlatformFee)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<TopItem> topItems = orderItemRepository
                .findTopItemsBetween(dayStart, dayEnd, OrderStatus.CANCELLED).stream()
                .limit(5)
                .map(row -> new TopItem((String) row[0], ((Number) row[1]).longValue()))
                .toList();

        return new AdminStatsResponse(today.size(), pickedUp, cancelled, revenue, commission, topItems);
    }
}
