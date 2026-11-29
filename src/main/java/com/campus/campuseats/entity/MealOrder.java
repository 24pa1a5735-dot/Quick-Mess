package com.campus.campuseats.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * A student's food order at one canteen.
 *
 * totalAmount = sum of (priceAtOrder x quantity) of all its items.
 * platformFee = 10% of totalAmount (the money CampusEats earns).
 * The student pays totalAmount + platformFee from their wallet
 * (or one meal credit from an active subscription).
 *
 * tokenNumber is a daily sequence per canteen (1, 2, 3 ... every day),
 * so the canteen can call out "Token 12!" like a real counter.
 */
@Entity
@Table(name = "orders")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MealOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The student who placed the order. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "canteen_id", nullable = false)
    private Canteen canteen;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status = OrderStatus.PLACED;

    /** Food cost only (without the platform fee). */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    /** 10% of totalAmount — CampusEats' commission. */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal platformFee;

    /** How the order was paid — decides how a cancellation is refunded. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMethod paymentMethod = PaymentMethod.WALLET;

    /** When paid with MEAL_CREDIT, the subscription that was used (for refunds). */
    private Long usedSubscriptionId;

    /** Chosen pickup window, e.g. "12:30-13:00". */
    private String pickupSlot;

    /** Daily sequential token, unique per canteen per day. */
    @Column(nullable = false)
    private int tokenNumber;

    private LocalDateTime orderTime;

    /** The dishes in this order. Cascade = items are saved/deleted with the order. */
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        this.orderTime = LocalDateTime.now();
    }
}
