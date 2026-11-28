package soa.dto;

import soa.entity.LoyaltyTransactionType;

import java.time.LocalDateTime;

public class LoyaltyTransactionResponse {

    private Long id;
    private Long orderId;
    private String orderNumber;
    private LoyaltyTransactionType type;
    private int points;
    private String description;
    private LocalDateTime createdAt;

    public LoyaltyTransactionResponse() {
    }

    public LoyaltyTransactionResponse(Long id, Long orderId, String orderNumber,
                                      LoyaltyTransactionType type, int points,
                                      String description, LocalDateTime createdAt) {
        this.id = id;
        this.orderId = orderId;
        this.orderNumber = orderNumber;
        this.type = type;
        this.points = points;
        this.description = description;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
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
