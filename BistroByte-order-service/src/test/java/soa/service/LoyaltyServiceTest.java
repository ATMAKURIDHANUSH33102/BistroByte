package soa.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import soa.entity.LoyaltyAccount;
import soa.entity.LoyaltyTransaction;
import soa.entity.LoyaltyTransactionType;
import soa.entity.Order;
import soa.entity.OrderChannel;
import soa.entity.OrderStatus;
import soa.repository.LoyaltyAccountRepository;
import soa.repository.LoyaltyTransactionRepository;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoyaltyServiceTest {

    @Mock
    private LoyaltyAccountRepository accountRepository;

    @Mock
    private LoyaltyTransactionRepository transactionRepository;

    @InjectMocks
    private LoyaltyService loyaltyService;

    @Test
    void awardPointsForDeliveredOrder_awardsOnePointPerTenRupeesSpent() {
        Order order = new Order(
                "ORD-1001",
                "customer1",
                OrderChannel.DINE_IN,
                new BigDecimal("560.00"),
                5,
                null,
                null
        );
        order.setId(42L);
        order.setStatus(OrderStatus.DELIVERED);
        order.setLoyaltyPointsAwarded(false);

        LoyaltyAccount account = new LoyaltyAccount("customer1", 10);

        when(transactionRepository.existsByOrderIdAndType(42L, LoyaltyTransactionType.EARNED)).thenReturn(false);
        when(accountRepository.findByCustomerUsername("customer1")).thenReturn(Optional.of(account));
        when(accountRepository.save(any(LoyaltyAccount.class))).thenAnswer(inv -> inv.getArgument(0));
        when(transactionRepository.save(any(LoyaltyTransaction.class))).thenAnswer(inv -> inv.getArgument(0));

        loyaltyService.awardPointsForDeliveredOrder(order);

        assertThat(order.getLoyaltyPointsAwarded()).isTrue();
        assertThat(account.getPoints()).isEqualTo(66);

        verify(accountRepository).save(account);

        ArgumentCaptor<LoyaltyTransaction> txCaptor = ArgumentCaptor.forClass(LoyaltyTransaction.class);
        verify(transactionRepository).save(txCaptor.capture());

        LoyaltyTransaction savedTx = txCaptor.getValue();
        assertThat(savedTx.getCustomerUsername()).isEqualTo("customer1");
        assertThat(savedTx.getOrderId()).isEqualTo(42L);
        assertThat(savedTx.getOrderNumber()).isEqualTo("ORD-1001");
        assertThat(savedTx.getType()).isEqualTo(LoyaltyTransactionType.EARNED);
        assertThat(savedTx.getPoints()).isEqualTo(56);
    }
}
