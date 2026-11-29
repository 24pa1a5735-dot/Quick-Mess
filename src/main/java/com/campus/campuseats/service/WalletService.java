package com.campus.campuseats.service;

import com.campus.campuseats.dto.WalletDto.TopupRequest;
import com.campus.campuseats.dto.WalletDto.WalletResponse;
import com.campus.campuseats.dto.WalletDto.WalletTransactionResponse;
import com.campus.campuseats.entity.TransactionType;
import com.campus.campuseats.entity.User;
import com.campus.campuseats.entity.Wallet;
import com.campus.campuseats.entity.WalletTransaction;
import com.campus.campuseats.exception.ApiException;
import com.campus.campuseats.repository.WalletRepository;
import com.campus.campuseats.repository.WalletTransactionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * The student's prepaid wallet.
 * Money only moves here through WalletTransaction rows (audit trail),
 * and every method runs in one transaction so balance + history
 * can never go out of sync.
 */
@Service
public class WalletService {

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository transactionRepository;

    public WalletService(WalletRepository walletRepository,
                         WalletTransactionRepository transactionRepository) {
        this.walletRepository = walletRepository;
        this.transactionRepository = transactionRepository;
    }

    public WalletResponse getBalance(User user) {
        Wallet wallet = getOrCreateWallet(user);
        return new WalletResponse(user.getId(), wallet.getBalance());
    }

    /**
     * MOCK UPI top-up. There is no real payment gateway in this project:
     * we simply record the UPI id, add the money and log the transaction.
     * In a real deployment this method would verify the payment with
     * Razorpay / a UPI provider BEFORE crediting the wallet.
     */
    @Transactional
    public WalletResponse topup(User user, TopupRequest req) {
        Wallet wallet = getOrCreateWallet(user);
        wallet.setBalance(wallet.getBalance().add(req.amount()));
        walletRepository.save(wallet);
        record(wallet, req.amount(), TransactionType.CREDIT,
                "Wallet top-up via UPI (mock)" + (req.upiId() != null ? " — " + req.upiId() : ""));
        return new WalletResponse(user.getId(), wallet.getBalance());
    }

    /** Newest-first transaction history for one student. */
    public List<WalletTransactionResponse> history(User user) {
        Wallet wallet = getOrCreateWallet(user);
        return transactionRepository.findByWalletIdOrderByCreatedAtDesc(wallet.getId()).stream()
                .map(t -> new WalletTransactionResponse(
                        t.getId(), t.getAmount(), t.getType(), t.getReason(), t.getCreatedAt()))
                .toList();
    }

    // ---- helpers used by OrderService / SubscriptionService ----

    /** Add money (refund, top-up) and write the audit row. */
    @Transactional
    public void credit(User user, java.math.BigDecimal amount, String reason) {
        Wallet wallet = getOrCreateWallet(user);
        wallet.setBalance(wallet.getBalance().add(amount));
        walletRepository.save(wallet);
        record(wallet, amount, TransactionType.CREDIT, reason);
    }

    /** Remove money (order payment, subscription purchase) and write the audit row. */
    @Transactional
    public void debit(User user, java.math.BigDecimal amount, String reason) {
        Wallet wallet = getOrCreateWallet(user);
        if (wallet.getBalance().compareTo(amount) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Insufficient wallet balance. Required: " + amount + ", available: " + wallet.getBalance());
        }
        wallet.setBalance(wallet.getBalance().subtract(amount));
        walletRepository.save(wallet);
        record(wallet, amount, TransactionType.DEBIT, reason);
    }

    public Wallet getOrCreateWallet(User user) {
        return walletRepository.findByUserId(user.getId()).orElseGet(() -> {
            Wallet wallet = new Wallet();
            wallet.setUser(user);
            wallet.setBalance(java.math.BigDecimal.ZERO);
            return walletRepository.save(wallet);
        });
    }

    private void record(Wallet wallet, java.math.BigDecimal amount, TransactionType type, String reason) {
        WalletTransaction tx = new WalletTransaction();
        tx.setWallet(wallet);
        tx.setAmount(amount);
        tx.setType(type);
        tx.setReason(reason);
        transactionRepository.save(tx);
    }
}
