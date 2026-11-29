package com.campus.campuseats.repository;

import com.campus.campuseats.entity.OrderItem;
import com.campus.campuseats.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

/** Used for "top items today" in the admin statistics. */
public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    @Query("SELECT oi.menuItem.name, SUM(oi.quantity) AS qty " +
           "FROM OrderItem oi JOIN oi.order o " +
           "WHERE o.orderTime >= :from AND o.orderTime < :to AND o.status <> :excluded " +
           "GROUP BY oi.menuItem.name ORDER BY qty DESC")
    List<Object[]> findTopItemsBetween(@Param("from") LocalDateTime from,
                                       @Param("to") LocalDateTime to,
                                       @Param("excluded") OrderStatus excluded);
}
