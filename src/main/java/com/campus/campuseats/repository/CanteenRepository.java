package com.campus.campuseats.repository;

import com.campus.campuseats.entity.Canteen;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CanteenRepository extends JpaRepository<Canteen, Long> {
    List<Canteen> findByActiveTrue();
}
