package soa.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import soa.dto.LoyaltyBalanceResponse;
import soa.dto.LoyaltyTransactionResponse;
import soa.entity.LoyaltyAccount;
import soa.entity.LoyaltyTransaction;
import soa.entity.LoyaltyTransactionType;
import soa.entity.Order;
import soa.repository.LoyaltyAccountRepository;
import soa.repository.LoyaltyTransactionRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class LoyaltyService {

    private static final String CURRENCY = "INR";
    private static final BigDecimal POINTS_PER_RUPEE_DISCOUNT = BigDecimal.TEN; // 100 points = ₹10
    private static final BigDecimal MAX_REDEMPTION_RATE = new BigDecimal("0.20"); // 20% of subtotal
    private static final BigDecimal RUPEES_PER_EARNED_POINT = BigDecimal.TEN; // ₹10 spent = 1 point

    private final LoyaltyAccountRepository accountRepository;
    private final LoyaltyTransactionRepository transactionRepository;

    public LoyaltyService(LoyaltyAccountRepository accountRepository,
                          LoyaltyTransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
    }

    public LoyaltyBalanceResponse getMyBalance(String username) {
        int points = accountRepository.findByCustomerUsername(username)
                .map(LoyaltyAccount::getPoints)
                .orElse(0);
        BigDecimal pointValue = calculateDiscount(points);
        return new LoyaltyBalanceResponse(points, pointValue, CURRENCY);
    }

    public List<LoyaltyTransactionResponse> getMyHistory(String username) {
        return transactionRepository.findByCustomerUsernameOrderByCreatedAtDesc(username)
                .stream()
                .map(tx -> new LoyaltyTransactionResponse(
                        tx.getId(),
                        tx.getOrderId(),
                        tx.getOrderNumber(),
                        tx.getType(),
                        tx.getPoints(),
                        tx.getDescription(),
                        tx.getCreatedAt()
                ))
                .collect(Collectors.toList());
    }

    /**
     * Validates and calculates the discount for a requested redemption without mutating balances yet.
     */
    public BigDecimal validateAndCalculateDiscount(String username, int pointsToRedeem, BigDecimal subtotal) {
        if (pointsToRedeem < 0) {
            throw new IllegalArgumentException("Loyalty points to redeem cannot be negative");
        }
        if (pointsToRedeem == 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }

        LoyaltyAccount account = accountRepository.findByCustomerUsername(username)
                .orElseGet(() -> new LoyaltyAccount(username, 0));

        if (pointsToRedeem > account.getPoints()) {
            throw new IllegalArgumentException(
                    "Insufficient loyalty points. Available: " + account.getPoints() + ", requested: " + pointsToRedeem);
        }

        BigDecimal maxDiscountAllowed = subtotal.multiply(MAX_REDEMPTION_RATE).setScale(2, RoundingMode.DOWN);
        int maxRedeemablePoints = maxDiscountAllowed.multiply(POINTS_PER_RUPEE_DISCOUNT).intValue();

        if (pointsToRedeem > maxRedeemablePoints) {
            throw new IllegalArgumentException(
                    "Maximum loyalty redemption is 20% of the order subtotal (max " + maxRedeemablePoints + " points)");
        }

        BigDecimal discount = calculateDiscount(pointsToRedeem);
        if (discount.compareTo(subtotal) > 0) {
            discount = subtotal;
        }
        return discount;
    }

    @Transactional
    public void recordRedemption(String username, Order order, int pointsRedeemed) {
        if (pointsRedeemed <= 0) {
            return;
        }
        LoyaltyAccount account = accountRepository.findByCustomerUsername(username)
                .orElseThrow(() -> new IllegalStateException("Loyalty account not found for user: " + username));

        if (account.getPoints() < pointsRedeemed) {
            throw new IllegalArgumentException("Insufficient loyalty points");
        }

        account.setPoints(account.getPoints() - pointsRedeemed);
        accountRepository.save(account);

        transactionRepository.save(new LoyaltyTransaction(
                username,
                order.getId(),
                order.getOrderNumber(),
                LoyaltyTransactionType.REDEEMED,
                pointsRedeemed,
                "Redeemed on order " + order.getOrderNumber()
        ));
    }

    @Transactional
    public void awardPointsForDeliveredOrder(Order order) {
        if (Boolean.TRUE.equals(order.getLoyaltyPointsAwarded())) {
            return;
        }
        if (transactionRepository.existsByOrderIdAndType(order.getId(), LoyaltyTransactionType.EARNED)) {
            order.setLoyaltyPointsAwarded(true);
            return;
        }

        BigDecimal spent = order.getTotalAmount() != null ? order.getTotalAmount() : BigDecimal.ZERO;
        int earnedPoints = spent.divideToIntegralValue(RUPEES_PER_EARNED_POINT).intValue();

        order.setLoyaltyPointsAwarded(true);

        if (earnedPoints <= 0) {
            return;
        }

        LoyaltyAccount account = accountRepository.findByCustomerUsername(order.getCustomerUsername())
                .orElseGet(() -> new LoyaltyAccount(order.getCustomerUsername(), 0));
        account.setPoints(account.getPoints() + earnedPoints);
        accountRepository.save(account);

        transactionRepository.save(new LoyaltyTransaction(
                order.getCustomerUsername(),
                order.getId(),
                order.getOrderNumber(),
                LoyaltyTransactionType.EARNED,
                earnedPoints,
                "Earned from delivered order " + order.getOrderNumber()
        ));
    }

    private BigDecimal calculateDiscount(int points) {
        return BigDecimal.valueOf(points).divide(POINTS_PER_RUPEE_DISCOUNT, 2, RoundingMode.DOWN);
    }
}
