package com.campus.campuseats.entity;

/** How an order was paid for — needed so a cancellation refunds the right thing. */
public enum PaymentMethod {
    WALLET,       // paid with wallet balance
    MEAL_CREDIT   // paid with one meal from an active subscription
}
