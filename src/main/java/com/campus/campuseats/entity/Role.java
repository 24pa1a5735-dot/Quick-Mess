package com.campus.campuseats.entity;

/**
 * Roles in the system.
 * STUDENT      - can browse menu, order, use wallet, buy subscriptions, rate orders
 * CANTEEN_STAFF - can manage menu items and update order status for their canteen
 * ADMIN        - can view revenue / platform statistics
 */
public enum Role {
    STUDENT,
    CANTEEN_STAFF,
    ADMIN
}
