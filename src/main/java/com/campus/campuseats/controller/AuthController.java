package com.campus.campuseats.controller;

import com.campus.campuseats.dto.AuthDto.AuthResponse;
import com.campus.campuseats.dto.AuthDto.LoginRequest;
import com.campus.campuseats.dto.AuthDto.RegisterRequest;
import com.campus.campuseats.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Public endpoints — no login needed (see SecurityConfig). */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /** Create an account. Returns a JWT so the user is logged in immediately. */
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(req));
    }

    /** Log in with email + password. Returns a JWT to send as "Authorization: Bearer <token>". */
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.login(req));
    }

    /** Demo one-tap login. Resets the demo student wallet to ₹500 for a fresh demo session. */
    @PostMapping("/demo-login")
    public ResponseEntity<AuthResponse> demoLogin(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.demoLogin(req));
    }
}
