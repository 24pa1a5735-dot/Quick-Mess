package com.campus.campuseats.service;

import com.campus.campuseats.dto.OrderDto.OrderItemRequest;
import com.campus.campuseats.dto.OrderDto.OrderItemResponse;
import com.campus.campuseats.dto.OrderDto.OrderResponse;
import com.campus.campuseats.dto.OrderDto.PlaceOrderRequest;
import com.campus.campuseats.dto.OrderDto.UpdateStatusRequest;
import com.campus.campuseats.dto.RatingDto.RatingRequest;
import com.campus.campuseats.dto.RatingDto.RatingResponse;
import com.campus.campuseats.entity.*;
import com.campus.campuseats.exception.ApiException;
import com.campus.campuseats.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Orders — the core of CampusEats.
 *
 * Business rules implemented here (NOT in the controller):
 *  1. All items must belong to the same canteen and be available.
 *  2. total = sum(price x qty); platformFee = 10% of total.
 *  3. Payment: wallet (total + fee) OR one meal credit from an active subscription.
 *  4. tokenNumber is a daily sequence per canteen (1, 2, 3 ... each day).
 *  5. Status flow: PLACED -> PREPARING -> READY -> PICKED_UP.
 *     CANCELLED only from PLACED/PREPARING, and it refunds the payment.
 *  6. Ratings only on PICKED_UP orders, one per order.
 *
 * Every method that moves money is @Transactional, so a failure half-way
 * rolls everything back — the wallet can never be charged without an order.
 */
@Service
public class OrderService {

    /** CampusEats earns 10% of every order. */
    private static final BigDecimal PLATFORM_FEE_RATE = new BigDecimal("0.10");

    /** Which status may follow which — anything else is rejected. */
    private static final Map<OrderStatus, OrderStatus> NEXT_STATUS = Map.of(
            OrderStatus.PLACED, OrderStatus.PREPARING,
            OrderStatus.PREPARING, OrderStatus.READY,
            OrderStatus.READY, OrderStatus.PICKED_UP);

    private final MealOrderRepository orderRepository;
    private final MenuItemRepository menuItemRepository;
    private final CanteenRepository canteenRepository;
    private final WalletService walletService;
    private final SubscriptionService subscriptionService;
    private final SubscriptionRepository subscriptionRepository;
    private final RatingRepository ratingRepository;

    public OrderService(MealOrderRepository orderRepository,
                        MenuItemRepository menuItemRepository,
                        CanteenRepository canteenRepository,
                        WalletService walletService,
                        SubscriptionService subscriptionService,
                        SubscriptionRepository subscriptionRepository,
                        RatingRepository ratingRepository) {
        this.orderRepository = orderRepository;
        this.menuItemRepository = menuItemRepository;
        this.canteenRepository = canteenRepository;
        this.walletService = walletService;
        this.subscriptionService = subscriptionService;
        this.subscriptionRepository = subscriptionRepository;
        this.ratingRepository = ratingRepository;
    }

    // ---------------- placing an order ----------------

    @Transactional
    public OrderResponse placeOrder(User student, PlaceOrderRequest req) {
        Canteen canteen = canteenRepository.findById(req.canteenId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Canteen not found"));
        if (!canteen.isActive()) {
            throw new ApiException("This canteen is currently closed for orders");
        }

        // Rule 1: every item must exist, belong to this canteen, and be available
        List<MenuItem> items = new ArrayList<>();
        for (OrderItemRequest line : req.items()) {
            MenuItem menuItem = menuItemRepository.findById(line.menuItemId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                            "Menu item not found: " + line.menuItemId()));
            if (!menuItem.getCanteen().getId().equals(canteen.getId())) {
                throw new ApiException("All items must belong to the same canteen");
            }
            if (menuItem.isDeleted() || !menuItem.isAvailable()) {
                throw new ApiException("Item is currently unavailable: " + menuItem.getName());
            }
            items.add(menuItem);
        }

        // Rule 2: totals (money is BigDecimal — never use double for money)
        BigDecimal total = BigDecimal.ZERO;
        for (int i = 0; i < items.size(); i++) {
            total = total.add(items.get(i).getPrice()
                    .multiply(BigDecimal.valueOf(req.items().get(i).quantity())));
        }
        BigDecimal fee = total.multiply(PLATFORM_FEE_RATE).setScale(2, RoundingMode.HALF_UP);

        // Rule 3: pay — wallet, or one meal credit from a subscription
        PaymentMethod paymentMethod = PaymentMethod.WALLET;
        Long usedSubscriptionId = null;
        if (req.useMealCredit()) {
            Subscription sub = subscriptionService.findUsableSubscription(student);
            if (sub == null) {
                throw new ApiException("No active subscription with meals remaining");
            }
            sub.setMealsRemaining(sub.getMealsRemaining() - 1);
            subscriptionRepository.save(sub);
            paymentMethod = PaymentMethod.MEAL_CREDIT;
            usedSubscriptionId = sub.getId();
            // A meal credit covers the whole order (food + platform fee)
        } else {
            walletService.debit(student, total.add(fee),
                    "Order payment at " + canteen.getName());
        }

        // Rule 4: daily token number, per canteen
        int token = nextTokenNumber(canteen.getId());

        MealOrder order = new MealOrder();
        order.setStudent(student);
        order.setCanteen(canteen);
        order.setStatus(OrderStatus.PLACED);
        order.setTotalAmount(total);
        order.setPlatformFee(fee);
        order.setPaymentMethod(paymentMethod);
        order.setUsedSubscriptionId(usedSubscriptionId);
        order.setPickupSlot(req.pickupSlot());
        order.setTokenNumber(token);

        // Snapshot the price of each item so later menu changes never rewrite history
        for (int i = 0; i < items.size(); i++) {
            OrderItem line = new OrderItem();
            line.setOrder(order);
            line.setMenuItem(items.get(i));
            line.setQuantity(req.items().get(i).quantity());
            line.setPriceAtOrder(items.get(i).getPrice());
            order.getItems().add(line);
        }
        return toDto(orderRepository.save(order));
    }

    /** Today's highest token in this canteen + 1 (or 1 for the first order of the day). */
    private int nextTokenNumber(Long canteenId) {
        LocalDateTime dayStart = LocalDate.now().atStartOfDay();
        Integer max = orderRepository.findMaxTokenToday(canteenId, dayStart, dayStart.plusDays(1));
        return (max == null) ? 1 : max + 1;
    }

    // ---------------- reading orders ----------------

    /** A student sees only their own orders, newest first. */
    @Transactional(readOnly = true)
    public List<OrderResponse> myOrders(User student) {
        return orderRepository.findByStudentIdOrderByOrderTimeDesc(student.getId()).stream()
                .map(this::toDto)
                .toList();
    }

    /** Staff view: all orders placed today (optionally filtered to one canteen). */
    @Transactional(readOnly = true)
    public List<OrderResponse> todaysOrders(Long canteenId) {
        LocalDateTime dayStart = LocalDate.now().atStartOfDay();
        LocalDateTime dayEnd = dayStart.plusDays(1);
        List<MealOrder> orders = (canteenId != null)
                ? orderRepository.findByCanteenIdAndOrderTimeBetweenOrderByOrderTimeAsc(canteenId, dayStart, dayEnd)
                : orderRepository.findByOrderTimeBetween(dayStart, dayEnd);
        return orders.stream().map(this::toDto).toList();
    }

    // ---------------- status changes ----------------

    /**
     * Staff move an order one step forward. Cancelling refunds the payment:
     * wallet orders get the money back, meal-credit orders get the meal back.
     */
    @Transactional
    public OrderResponse updateStatus(Long orderId, UpdateStatusRequest req) {
        MealOrder order = requireOrder(orderId);
        OrderStatus current = order.getStatus();
        OrderStatus target = req.status();

        if (target == OrderStatus.CANCELLED) {
            // Rule 5: cancel only from PLACED or PREPARING
            if (current != OrderStatus.PLACED && current != OrderStatus.PREPARING) {
                throw new ApiException("Cannot cancel an order that is " + current);
            }
            refund(order);
        } else {
            // Rule 5: only the exact next step is allowed (no skipping, no going back)
            if (NEXT_STATUS.get(current) != target) {
                throw new ApiException("Invalid status change: " + current + " -> " + target);
            }
        }
        order.setStatus(target);
        return toDto(orderRepository.save(order));
    }

    private void refund(MealOrder order) {
        if (order.getPaymentMethod() == PaymentMethod.MEAL_CREDIT && order.getUsedSubscriptionId() != null) {
            subscriptionRepository.findById(order.getUsedSubscriptionId()).ifPresent(sub -> {
                sub.setMealsRemaining(sub.getMealsRemaining() + 1);
                subscriptionRepository.save(sub);
            });
        } else {
            walletService.credit(order.getStudent(),
                    order.getTotalAmount().add(order.getPlatformFee()),
                    "Refund for cancelled order, token " + order.getTokenNumber());
        }
    }

    // ---------------- ratings ----------------

    /** Rule 6: only the student who ordered, only after pickup, only once. */
    @Transactional
    public RatingResponse rateOrder(User student, Long orderId, RatingRequest req) {
        MealOrder order = requireOrder(orderId);
        if (!order.getStudent().getId().equals(student.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only rate your own orders");
        }
        if (order.getStatus() != OrderStatus.PICKED_UP) {
            throw new ApiException("You can only rate an order after picking it up");
        }
        if (ratingRepository.existsByOrderId(orderId)) {
            throw new ApiException("This order has already been rated");
        }
        Rating rating = new Rating();
        rating.setOrder(order);
        rating.setStars(req.stars());
        rating.setComment(req.comment());
        rating = ratingRepository.save(rating);
        return new RatingResponse(rating.getId(), order.getId(),
                rating.getStars(), rating.getComment(), rating.getCreatedAt());
    }

    // ---------------- helpers ----------------

    private MealOrder requireOrder(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    private OrderResponse toDto(MealOrder o) {
        List<OrderItemResponse> lines = o.getItems().stream()
                .map(i -> new OrderItemResponse(
                        i.getMenuItem().getId(), i.getMenuItem().getName(),
                        i.getQuantity(), i.getPriceAtOrder()))
                .toList();
        return new OrderResponse(o.getId(), o.getStudent().getName(), o.getCanteen().getName(),
                o.getStatus(), o.getTotalAmount(), o.getPlatformFee(), o.getPaymentMethod(),
                o.getPickupSlot(), o.getTokenNumber(), o.getOrderTime(), lines);
    }
}
