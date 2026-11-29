package com.campus.campuseats.config;

import com.campus.campuseats.entity.*;
import com.campus.campuseats.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.util.List;

/**
 * Seed data — runs once on every application start.
 * With H2 (ddl-auto=create-drop) the tables are empty each time, so this
 * always seeds. With MySQL (ddl-auto=update) it seeds only if the
 * canteen table is empty, so it never duplicates data.
 *
 * Demo accounts (password for all: "password123"):
 *   student@campus.edu  — STUDENT, wallet ₹500
 *   staff@campus.edu    — CANTEEN_STAFF
 *   admin@campus.edu    — ADMIN
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final CanteenRepository canteenRepository;
    private final MenuItemRepository menuItemRepository;
    private final SubscriptionPlanRepository planRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository,
                      WalletRepository walletRepository,
                      CanteenRepository canteenRepository,
                      MenuItemRepository menuItemRepository,
                      SubscriptionPlanRepository planRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.canteenRepository = canteenRepository;
        this.menuItemRepository = menuItemRepository;
        this.planRepository = planRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (canteenRepository.count() > 0) {
            return; // already seeded (MySQL profile)
        }

        // ---- 4 canteens ----
        Canteen main = createCanteen("Main Canteen", "Near CSE Block, Ground Floor", 8, 20);
        Canteen boys = createCanteen("Boys Canteen", "Boys Hostel Block, Ground Floor", 8, 21);
        Canteen girls = createCanteen("Girls Canteen", "Girls Hostel Block, Ground Floor", 8, 21);
        Canteen mess = createCanteen("Mess Canteen", "Central Square Block", 7, 21);

        // ---- menu items across canteens ----
        List<MenuItem> menu = List.of(
                // Main Canteen
                item(main, "Veg Biryani", "Fragrant basmati rice, veggies, raita", "120", Category.VEG, 15),
                item(main, "Chicken Biryani", "Hyderabadi style, mirchi ka salan", "150", Category.NON_VEG, 20),
                item(main, "Masala Dosa", "Crispy dosa, potato masala, chutney", "50", Category.VEG, 10),
                item(main, "Egg Fried Rice", "Indo-Chinese style, chilli sauce", "90", Category.NON_VEG, 12),
                item(main, "Veg Manchuria", "Crispy veg balls in Manchurian sauce", "80", Category.SNACKS, 10),
                item(main, "Samosa (2 pc)", "Potato-peas filling, mint chutney", "30", Category.SNACKS, 5),
                item(main, "Filter Coffee", "South Indian strong filter coffee", "20", Category.BEVERAGES, 3),
                item(main, "Lunch Combo", "Rice + dal + curry + curd + papad", "99", Category.COMBO, 15),
                // Boys Canteen
                item(boys, "Paneer Roll", "Grilled paneer wrap with mint mayo", "75", Category.VEG, 8),
                item(boys, "Chicken Burger", "Crispy chicken patty, cheese, fries", "110", Category.NON_VEG, 12),
                item(boys, "Masala Maggi", "Hot street-style spiced noodles", "40", Category.SNACKS, 6),
                item(boys, "Cold Coffee", "Chilled blended coffee with ice cream", "55", Category.BEVERAGES, 4),
                // Girls Canteen
                item(girls, "Veg Sandwich", "Grilled cheese & veggie club sandwich", "60", Category.VEG, 8),
                item(girls, "Penne Pasta", "Creamy white sauce pasta with herbs", "95", Category.VEG, 12),
                item(girls, "Steamed Momos", "6 pcs veg momos with spicy chutney", "65", Category.SNACKS, 10),
                item(girls, "Mango Juice", "Fresh chilled mango juice", "40", Category.BEVERAGES, 3),
                // Mess Canteen (Central Square Block)
                item(mess, "Full South Thali", "Rice, sambar, rasam, 2 curries, curd, sweet", "90", Category.COMBO, 10),
                item(mess, "Aloo Paratha (2 pc)", "Stuffed paratha with curd & pickle", "60", Category.VEG, 10),
                item(mess, "Idli Vada Combo", "3 soft idlis + 1 crispy vada + sambar", "45", Category.VEG, 6),
                item(mess, "Masala Chai", "Hot ginger cardamom tea", "15", Category.BEVERAGES, 3));
        menuItemRepository.saveAll(menu);

        // ---- 2 subscription plans ----
        SubscriptionPlan weekly = new SubscriptionPlan();
        weekly.setName("Weekly Veg Pass");
        weekly.setPrice(new BigDecimal("499"));
        weekly.setDurationDays(7);
        weekly.setMealsIncluded(7);
        planRepository.save(weekly);

        SubscriptionPlan monthly = new SubscriptionPlan();
        monthly.setName("Monthly Veg Pass");
        monthly.setPrice(new BigDecimal("1999"));
        monthly.setDurationDays(30);
        monthly.setMealsIncluded(30);
        planRepository.save(monthly);

        // ---- demo users (all passwords: "password123") ----
        createUser("Asha Student", "student@campus.edu", "9876543210", Role.STUDENT,
                new BigDecimal("500"), "Girls Hostel - Block B", "Room 204, Girls Hostel Block B, Campus");
        createUser("Ravi Staff", "staff@campus.edu", "9876543211", Role.CANTEEN_STAFF, null, null, null);
        createUser("Admin", "admin@campus.edu", "9876543212", Role.ADMIN, null, null, null);
    }

    private Canteen createCanteen(String name, String location, int openHour, int closeHour) {
        Canteen c = new Canteen();
        c.setName(name);
        c.setLocation(location);
        c.setOpeningTime(LocalTime.of(openHour, 0));
        c.setClosingTime(LocalTime.of(closeHour, 0));
        c.setActive(true);
        return canteenRepository.save(c);
    }

    private MenuItem item(Canteen canteen, String name, String description,
                          String price, Category category, int prepMinutes) {
        MenuItem m = new MenuItem();
        m.setCanteen(canteen);
        m.setName(name);
        m.setDescription(description);
        m.setPrice(new BigDecimal(price));
        m.setCategory(category);
        m.setPrepTimeMinutes(prepMinutes);
        m.setAvailable(true);
        return m;
    }

    /** Creates a user and, if a balance is given, a wallet pre-loaded with it. */
    private void createUser(String name, String email, String phone, Role role,
                            BigDecimal walletBalance, String hostel, String address) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode("password123"));
        user.setPhone(phone);
        user.setHostel(hostel);
        user.setAddress(address);
        user.setRole(role);
        user = userRepository.save(user);

        if (walletBalance != null) {
            Wallet wallet = new Wallet();
            wallet.setUser(user);
            wallet.setBalance(walletBalance);
            walletRepository.save(wallet);
        }
    }
}
