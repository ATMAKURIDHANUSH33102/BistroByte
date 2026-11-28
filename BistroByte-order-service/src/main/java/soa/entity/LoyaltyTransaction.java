package soa.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "loyalty_transactions")
public class LoyaltyTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String customerUsername;

    private Long orderId;

    private String orderNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LoyaltyTransactionType type;

    @Column(nullable = false)
    private int points;

    private String description;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public LoyaltyTransaction() {
    }

    public LoyaltyTransaction(String customerUsername, Long orderId, String orderNumber,
                              LoyaltyTransactionType type, int points, String description) {
        this.customerUsername = customerUsername;
        this.orderId = orderId;
        this.orderNumber = orderNumber;
        this.type = type;
        this.points = points;
        this.description = description;
        this.createdAt = LocalDateTime.now();
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getCustomerUsername() {
        return customerUsername;
    }

    public Long getOrderId() {
        return orderId;
    }

    public String getOrderNumber() {
        return orderNumber;
    }

    public LoyaltyTransactionType getType() {
        return type;
    }

    public int getPoints() {
        return points;
    }

    public String getDescription() {
        return description;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
