package com.campus.campuseats.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * One dish/drink on a canteen's menu.
 * The price here is the "live" price; when a student orders, the price
 * at that moment is copied into OrderItem.priceAtOrder so that later
 * price changes never rewrite history.
 */
@Entity
@Table(name = "menu_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MenuItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "canteen_id", nullable = false)
    private Canteen canteen;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Category category;

    /** Staff can switch a dish off when it is sold out. */
    private boolean available = true;

    /** Rough time (in minutes) the kitchen needs for this item. */
    private int prepTimeMinutes;

    /** Optional custom image URL provided by staff. */
    private String imageUrl;

    /** Soft-delete flag so removing a dish preserves historical order receipts. */
    private boolean deleted = false;
}
