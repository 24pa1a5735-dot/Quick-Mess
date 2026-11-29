package com.campus.campuseats.dto;

import com.campus.campuseats.entity.OrderStatus;
import com.campus.campuseats.entity.PaymentMethod;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** DTOs for orders. */
public class OrderDto {

    public record OrderItemRequest(
            @NotNull Long menuItemId,
            @Min(value = 1, message = "Quantity must be at least 1") int quantity) {
    }

    public record PlaceOrderRequest(
            @NotNull Long canteenId,
            String pickupSlot,
            /** true = pay with one meal credit from an active subscription */
            boolean useMealCredit,
            @NotEmpty(message = "Order must contain at least one item") List<OrderItemRequest> items) {
    }

    public record OrderItemResponse(
            Long menuItemId,
            String menuItemName,
            int quantity,
            BigDecimal priceAtOrder) {
    }

    public record OrderResponse(
            Long id,
            String studentName,
            String canteenName,
            OrderStatus status,
            BigDecimal totalAmount,
            BigDecimal platformFee,
            PaymentMethod paymentMethod,
            String pickupSlot,
            int tokenNumber,
            LocalDateTime orderTime,
            List<OrderItemResponse> items) {
    }

    /** Body for PATCH /api/orders/{id}/status */
    public record UpdateStatusRequest(@NotNull OrderStatus status) {
    }
}
