package soa.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import soa.entity.LoyaltyTransaction;
import soa.entity.LoyaltyTransactionType;

import java.util.List;

@Repository
public interface LoyaltyTransactionRepository extends JpaRepository<LoyaltyTransaction, Long> {
    List<LoyaltyTransaction> findByCustomerUsernameOrderByCreatedAtDesc(String customerUsername);

    boolean existsByOrderIdAndType(Long orderId, LoyaltyTransactionType type);
}
