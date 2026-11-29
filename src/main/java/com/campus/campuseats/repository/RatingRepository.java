package com.campus.campuseats.repository;

import com.campus.campuseats.entity.Rating;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RatingRepository extends JpaRepository<Rating, Long> {
    Optional<Rating> findByOrderId(Long orderId);
    boolean existsByOrderId(Long orderId);
}
