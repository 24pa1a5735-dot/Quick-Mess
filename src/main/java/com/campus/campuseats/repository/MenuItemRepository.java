package com.campus.campuseats.repository;

import com.campus.campuseats.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    List<MenuItem> findByCanteenId(Long canteenId);
    List<MenuItem> findByCanteenIdAndDeletedFalse(Long canteenId);
    List<MenuItem> findByCanteenIdAndAvailableTrue(Long canteenId);
}
