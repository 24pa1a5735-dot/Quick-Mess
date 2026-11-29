package com.campus.campuseats.entity;

/**
 * Lifecycle of an order.
 *   PLACED -> PREPARING -> READY -> PICKED_UP
 *   CANCELLED is allowed only from PLACED or PREPARING.
 */
public enum OrderStatus {
    PLACED,
    PREPARING,
    READY,
    PICKED_UP,
    CANCELLED
}
