package com.campus.campuseats.controller;

import com.campus.campuseats.dto.WalletDto.TopupRequest;
import com.campus.campuseats.dto.WalletDto.WalletResponse;
import com.campus.campuseats.dto.WalletDto.WalletTransactionResponse;
import com.campus.campuseats.service.CurrentUserProvider;
import com.campus.campuseats.service.WalletService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** The student's wallet: balance, mock UPI top-up, transaction history. */
@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private final WalletService walletService;
    private final CurrentUserProvider currentUser;

    public WalletController(WalletService walletService, CurrentUserProvider currentUser) {
        this.walletService = walletService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public ResponseEntity<WalletResponse> getBalance() {
        return ResponseEntity.ok(walletService.getBalance(currentUser.get()));
    }

    /** Add money with a MOCK UPI payment (no real gateway — see WalletService). */
    @PostMapping("/topup")
    public ResponseEntity<WalletResponse> topup(@Valid @RequestBody TopupRequest req) {
        return ResponseEntity.ok(walletService.topup(currentUser.get(), req));
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<WalletTransactionResponse>> history() {
        return ResponseEntity.ok(walletService.history(currentUser.get()));
    }
}
