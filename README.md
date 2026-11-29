# CampusEats — Smart Canteen Pre-Ordering System

A **B.Tech Community Service Project (CSP)** built with **Java 17 + Spring Boot 3.3**.
Students pre-order food from the college canteen from their phone, pay from a
prepaid wallet (or a meal subscription), and pick it up with a token number —
no queues, no "food over" surprises. Canteen staff manage the menu and the
order queue; the admin sees daily revenue and the 10% platform commission.

## Tech stack

| Layer | Technology |
|---|---|
| Language / framework | Java 17, Spring Boot 3.3.5, Maven |
| Data | Spring Data JPA + Hibernate, H2 (default) / MySQL (optional) |
| Security | Spring Security, JWT (JJWT), BCrypt password hashing |
| Validation | Bean Validation (`@Valid`, `@NotBlank`, `@Min`, ...) |
| Boilerplate | Lombok |
| Money | `BigDecimal` everywhere (never `double` for money) |

## How to run (zero setup)

**Prerequisites:** Java 17+ and Maven 3.8+.

```bash
cd campuseats
mvn spring-boot:run
```

That's it. The app starts on **http://localhost:8080** with an **H2 in-memory
database** — no database to install, no config to change. Tables are created
automatically and demo data is seeded on every start.

- H2 console: http://localhost:8080/h2-console
  (JDBC URL `jdbc:h2:mem:campuseatsdb`, user `sa`, empty password)

## Visual website (see it in your browser)

The project now includes a complete web UI (`src/main/resources/static/` —
plain HTML/CSS/JS, no build step). Spring Boot serves it automatically, so
there is nothing extra to install or configure.

1. Start the app (see above).
2. Open **http://localhost:8080** in your browser (works on your phone too —
   open `http://<your-laptop-IP>:8080` from the phone on the same Wi-Fi).
3. Log in with one click using a demo button, or type the email + password
   yourself. All demo passwords are `password123`:

   | Button | What you see |
   |---|---|
   | 🎓 Student | Menu as food cards, add to cart, pickup slot, wallet + mock UPI top-up, My Orders with token number + live status, meal passes |
   | 👨‍🍳 Canteen Staff | Today's order queue (mark PREPARING → READY → PICKED_UP), menu availability toggles, add a dish |
   | 📊 Admin | Today's orders, revenue, commission earned, top-selling items |

   Try the full journey: log in as Student → add 2 × Veg Biryani → place the
   order (token #1) → open another tab, log in as Staff → mark it PREPARING,
   then READY → back in the student tab, refresh My Orders and watch the
   status change. The UI calls the real API for every button — nothing is
   faked. (Wallet top-up is a MOCK — no real money moves.)

## Run in VS Code

1. Unzip the project and open the `campuseats` folder in VS Code
   (**File → Open Folder**).
2. Install the **Extension Pack for Java** (Microsoft) when VS Code suggests
   it. (Optional but handy: **Spring Boot Extension Pack**.)
3. Pick one of these two ways to start it:
   - **Terminal (easiest):** open VS Code's terminal (`` Ctrl+` ``) and run
     `./mvnw spring-boot:run` — the Maven wrapper is included, so you do
     **not** need Maven installed. (On Windows use `mvnw.cmd
     spring-boot:run`.) If you already have Maven, `mvn spring-boot:run`
     works the same.
   - **Run button:** open
     `src/main/java/com/campus/campuseats/CampusEatsApplication.java` and
     click **Run** above the `main` method.
4. Wait for `Started CampusEatsApplication` in the terminal, then open
   http://localhost:8080 as above. Stop the app with `Ctrl+C` in the
   terminal.

> **First run needs internet** — Maven downloads Spring Boot the first time
> (a few minutes). After that it works offline.

## Demo accounts (password for all: `password123`)

| Email | Role | Notes |
|---|---|---|
| `student@campus.edu` | STUDENT | Wallet pre-loaded with ₹500 |
| `staff@campus.edu` | CANTEEN_STAFF | Can manage menu + order status |
| `admin@campus.edu` | ADMIN | Can view `/api/admin/stats` |

Seed data also includes **1 canteen** ("Main Canteen"), **8 menu items** and
**2 subscription plans** (Weekly Veg Pass ₹499, Monthly Veg Pass ₹1999).

## Quick test with curl

```bash
# 1. Log in as the student and save the token
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@campus.edu","password":"password123"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")

# 2. Browse canteens and the menu
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/canteens
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/canteens/1/menu

# 3. Place an order (2 x Veg Biryani, id 1) — ₹240 + 10% fee = ₹264 from wallet
curl -s -X POST http://localhost:8080/api/orders \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"canteenId":1,"pickupSlot":"12:30-13:00","useMealCredit":false,
       "items":[{"menuItemId":1,"quantity":2}]}'

# 4. Check wallet balance (₹500 - ₹264 = ₹236)
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/wallet

# 5. Mock UPI top-up (no real payment gateway — this is a MOCK endpoint)
curl -s -X POST http://localhost:8080/api/wallet/topup \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"amount":200,"upiId":"student@okhdfc"}'
```

## API reference

All endpoints except `/api/auth/**` need the header
`Authorization: Bearer <token>`.

### Auth
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create account (also returns a JWT). `role` optional, default STUDENT |
| POST | `/api/auth/login` | public | Log in, returns JWT |

### Canteens & menu
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/canteens` | any | List active canteens |
| GET | `/api/canteens/{id}/menu` | any | Menu of one canteen |
| POST | `/api/menu` | CANTEEN_STAFF | Add a dish |
| PATCH | `/api/menu/{id}/availability` | CANTEEN_STAFF | Toggle dish availability (sold out / back) |

### Orders
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/orders` | STUDENT | Place a pre-order (wallet or meal credit) |
| GET | `/api/orders/my` | STUDENT | My order history |
| GET | `/api/orders/canteen?canteenId=1` | CANTEEN_STAFF | Today's orders (all canteens if no id) |
| PATCH | `/api/orders/{id}/status` | CANTEEN_STAFF | Advance status or cancel (refunds) |
| POST | `/api/orders/{id}/rate` | STUDENT | Rate a picked-up order (1–5 stars) |

### Wallet
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/wallet` | any | My balance |
| POST | `/api/wallet/topup` | any | Mock UPI top-up (no real money moves) |
| GET | `/api/wallet/transactions` | any | My transaction history |

### Subscriptions
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/subscriptions/plans` | any | List meal plans |
| POST | `/api/subscriptions/buy` | STUDENT | Buy a plan with wallet money |
| GET | `/api/subscriptions/my` | STUDENT | My subscriptions |

### Admin
| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | ADMIN | Today's orders, revenue, commission, top items |

## Business rules (the viva answers)

1. **Placing an order** — all items must belong to the same canteen and be
   `available`. `total = sum(price x qty)`, `platformFee = 10% of total`.
   The student pays `total + fee` from the wallet (error if insufficient),
   **or** one meal credit if they have an active subscription with
   `mealsRemaining > 0`. A daily sequential **token number** is generated per
   canteen (1, 2, 3… each day).
2. **Status flow** — `PLACED -> PREPARING -> READY -> PICKED_UP`. Steps cannot be
   skipped or reversed. `CANCELLED` is allowed only from `PLACED`/`PREPARING`
   and **refunds** the payment (wallet money back, or the meal credit back).
3. **Roles** — staff toggle menu availability and update order status;
   students see only their own orders; ratings are allowed only on
   `PICKED_UP` orders, once per order.
4. **Money safety** — every money-moving method is `@Transactional`, so a
   failure rolls back both the balance and the audit row. Prices are snapshotted
   into `OrderItem.priceAtOrder`, so later menu changes never rewrite old bills.

## Switching to MySQL

1. Install MySQL and note your username/password.
2. Edit the credentials in `src/main/resources/application-mysql.properties`
   (that file already exists — it overrides the H2 settings when active).
3. Run with the profile:
   ```bash
   mvn spring-boot:run -Dspring-boot.run.profiles=mysql
   ```
   The database `campuseatsdb` is created automatically; `DataSeeder` seeds
   the demo data only if the tables are empty.

## Project structure

```
src/main/java/com/campus/campuseats/
├── CampusEatsApplication.java      # entry point
├── config/DataSeeder.java          # demo data (1 canteen, 8 dishes, 2 plans, 3 users)
├── entity/                         # JPA tables: User, Canteen, MenuItem, MealOrder,
│                                   #   OrderItem, Wallet, WalletTransaction,
│                                   #   SubscriptionPlan, Subscription, Rating + enums
├── dto/                            # request/response records (never expose entities)
├── repository/                     # Spring Data JPA interfaces
├── service/                        # business rules live here (Auth, Order, Wallet,
│                                   #   Canteen, Subscription, Admin, CurrentUserProvider)
├── controller/                     # thin REST controllers
├── security/                       # JwtUtil, JwtFilter, SecurityConfig,
│                                   #   CustomUserDetailsService
└── exception/                      # ApiException + GlobalExceptionHandler
src/test/java/com/campus/campuseats/
├── CampusEatsApplicationTests.java # context smoke test
└── OrderServiceTest.java           # order flow: totals, fee, token, refund, status rules
```

## Run the tests

```bash
mvn test
```

`OrderServiceTest` verifies the core flow against the real H2 database:
order totals + 10% fee, daily token numbers, wallet deduction, cancel-refund,
and the no-skipping status rule.

## Notes / limitations (be honest in the viva)

- **Payments are mocked.** `POST /api/wallet/topup` pretends a UPI payment
  succeeded. A real deployment would verify the payment with Razorpay/a UPI
  provider *before* crediting the wallet.
- **JWT secret** in `application.properties` is a demo value — change it in
  production and keep it out of source control.
- **No frontend** is included — this is the backend API. Any frontend
  (Thymeleaf, React, or a mobile app) can consume it.
