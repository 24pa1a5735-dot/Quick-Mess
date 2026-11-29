package com.campus.campuseats;

import com.campus.campuseats.dto.OrderDto.OrderItemRequest;
import com.campus.campuseats.dto.OrderDto.OrderResponse;
import com.campus.campuseats.dto.OrderDto.PlaceOrderRequest;
import com.campus.campuseats.dto.OrderDto.UpdateStatusRequest;
import com.campus.campuseats.dto.WalletDto.WalletResponse;
import com.campus.campuseats.entity.MenuItem;
import com.campus.campuseats.entity.OrderStatus;
import com.campus.campuseats.entity.User;
import com.campus.campuseats.exception.ApiException;
import com.campus.campuseats.repository.MenuItemRepository;
import com.campus.campuseats.repository.UserRepository;
import com.campus.campuseats.service.OrderService;
import com.campus.campuseats.service.WalletService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Integration tests for the order flow, running against the real
 * H2 database with the seed data (student@campus.edu has ₹500 in the wallet).
 * Each test runs in a transaction that is rolled back afterwards.
 */
@SpringBootTest
@Transactional
class OrderServiceTest {

    @Autowired
    private OrderService orderService;

    @Autowired
    private WalletService walletService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    private User student() {
        return userRepository.findByEmail("student@campus.edu").orElseThrow();
    }

    /** Place an order for 2 x Veg Biryani (₹120) = ₹240 + 10% fee (₹24) = ₹264. */
    private OrderResponse placeBiryaniOrder() {
        MenuItem biryani = menuItemRepository.findByCanteenId(1L).stream()
                .filter(m -> m.getName().equals("Veg Biryani"))
                .findFirst().orElseThrow();
        PlaceOrderRequest req = new PlaceOrderRequest(1L, "12:30-13:00", false,
                List.of(new OrderItemRequest(biryani.getId(), 2)));
        return orderService.placeOrder(student(), req);
    }

    @Test
    void placeOrder_chargesWalletAndIssuesToken() {
        OrderResponse order = placeBiryaniOrder();

        assertEquals(OrderStatus.PLACED, order.status());
        assertEquals(0, new BigDecimal("240.00").compareTo(order.totalAmount()));
        assertEquals(0, new BigDecimal("24.00").compareTo(order.platformFee()));
        assertEquals(1, order.tokenNumber()); // first order of the day

        WalletResponse wallet = walletService.getBalance(student());
        assertEquals(0, new BigDecimal("236.00").compareTo(wallet.balance())); // 500 - 264
    }

    @Test
    void placeOrder_insufficientBalance_rejected() {
        // Drain the wallet first, then try to order
        walletService.debit(student(), new BigDecimal("500"), "test drain");
        assertThrows(ApiException.class, this::placeBiryaniOrder);
    }

    @Test
    void cancelOrder_refundsWallet() {
        OrderResponse order = placeBiryaniOrder();
        orderService.updateStatus(order.id(), new UpdateStatusRequest(OrderStatus.CANCELLED));

        WalletResponse wallet = walletService.getBalance(student());
        assertEquals(0, new BigDecimal("500.00").compareTo(wallet.balance())); // fully refunded
    }

    @Test
    void statusCannotSkipSteps() {
        OrderResponse order = placeBiryaniOrder();
        // PLACED -> READY skips PREPARING, so it must fail
        assertThrows(ApiException.class,
                () -> orderService.updateStatus(order.id(), new UpdateStatusRequest(OrderStatus.READY)));
    }

    @Test
    void happyPathStatusFlow() {
        OrderResponse order = placeBiryaniOrder();
        order = orderService.updateStatus(order.id(), new UpdateStatusRequest(OrderStatus.PREPARING));
        assertEquals(OrderStatus.PREPARING, order.status());
        order = orderService.updateStatus(order.id(), new UpdateStatusRequest(OrderStatus.READY));
        assertEquals(OrderStatus.READY, order.status());
        order = orderService.updateStatus(order.id(), new UpdateStatusRequest(OrderStatus.PICKED_UP));
        assertEquals(OrderStatus.PICKED_UP, order.status());
        // A picked-up order can no longer be cancelled
        final Long id = order.id();
        assertThrows(ApiException.class,
                () -> orderService.updateStatus(id, new UpdateStatusRequest(OrderStatus.CANCELLED)));
    }
}
