package soa.repository;

import soa.entity.Order;
import soa.entity.OrderChannel;
import soa.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByCustomerUsername(String customerUsername);

    Optional<Order> findByOrderNumber(String orderNumber);

    List<Order> findByStatus(OrderStatus status);

    List<Order> findByChannel(OrderChannel channel);

    List<Order> findByStatusAndChannel(OrderStatus status, OrderChannel channel);
}

