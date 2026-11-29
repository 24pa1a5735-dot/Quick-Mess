package com.campus.campuseats.service;

import com.campus.campuseats.dto.AuthDto.AuthResponse;
import com.campus.campuseats.dto.AuthDto.LoginRequest;
import com.campus.campuseats.dto.AuthDto.RegisterRequest;
import com.campus.campuseats.entity.Role;
import com.campus.campuseats.entity.User;
import com.campus.campuseats.entity.Wallet;
import com.campus.campuseats.exception.ApiException;
import com.campus.campuseats.repository.UserRepository;
import com.campus.campuseats.repository.WalletRepository;
import com.campus.campuseats.repository.WalletTransactionRepository;
import com.campus.campuseats.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

/**
 * Registration and login.
 * Every new user automatically gets an empty wallet (balance 0).
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository,
                       WalletRepository walletRepository,
                       WalletTransactionRepository walletTransactionRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
    }

    /** Create a user + wallet. Email must be unique; password is BCrypt-hashed. */
    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmail(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        User user = new User();
        user.setName(req.name());
        user.setEmail(req.email());
        user.setPassword(passwordEncoder.encode(req.password()));
        user.setPhone(req.phone());
        user.setRole(req.role() != null ? req.role() : Role.STUDENT);
        user = userRepository.save(user);

        Wallet wallet = new Wallet();
        wallet.setUser(user);
        wallet.setBalance(BigDecimal.ZERO);
        walletRepository.save(wallet);

        // Registering also logs the user in straight away
        return issueToken(user);
    }

    /** Check email + password, then hand back a JWT. */
    public AuthResponse login(LoginRequest req) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email(), req.password()));
        UserDetails userDetails = (UserDetails) auth.getPrincipal();
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User not found"));
        return issueToken(user);
    }

    /** Demo login: authenticates and resets the demo student's wallet to ₹500. */
    @Transactional
    public AuthResponse demoLogin(LoginRequest req) {
        AuthResponse res = login(req);
        if ("student@campus.edu".equalsIgnoreCase(res.email())) {
            walletRepository.findByUserId(res.userId()).ifPresent(wallet -> {
                wallet.setBalance(new BigDecimal("500.00"));
                walletRepository.save(wallet);
                walletTransactionRepository.deleteByWalletId(wallet.getId());
            });
        }
        return res;
    }

    private AuthResponse issueToken(User user) {
        var userDetails = new org.springframework.security.core.userdetails.User(
                user.getEmail(), user.getPassword(), java.util.List.of());
        String token = jwtUtil.generateToken(userDetails, user.getRole().name());
        return new AuthResponse(token, user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}
