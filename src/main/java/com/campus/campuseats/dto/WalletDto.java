package com.campus.campuseats.dto;

import com.campus.campuseats.entity.TransactionType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** DTOs for the wallet. */
public class WalletDto {

    public record WalletResponse(
            Long userId,
            BigDecimal balance) {
    }

    /** Mock UPI top-up. No real payment gateway — the "upiId" is just recorded. */
    public record TopupRequest(
            @NotNull @DecimalMin(value = "1.0", message = "Top-up amount must be at least 1") BigDecimal amount,
            String upiId) {
    }

    public record WalletTransactionResponse(
            Long id,
            BigDecimal amount,
            TransactionType type,
            String reason,
            LocalDateTime createdAt) {
    }
}
