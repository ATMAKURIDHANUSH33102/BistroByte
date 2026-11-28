package soa.dto;

import soa.entity.OrderChannel;
import soa.entity.OrderStatus;

import java.time.LocalDateTime;
import java.util.List;

public class OrderTrackingResponse {

    private String orderNumber;
    private OrderStatus currentStatus;
    private OrderChannel channel;
    private Integer estimatedMinutesRemaining;
    private List<String> progressTimeline;
    private LocalDateTime lastUpdated;

    public OrderTrackingResponse() {
    }

    public OrderTrackingResponse(String orderNumber, OrderStatus currentStatus, OrderChannel channel,
                                 Integer estimatedMinutesRemaining, List<String> progressTimeline,
                                 LocalDateTime lastUpdated) {
        this.orderNumber = orderNumber;
        this.currentStatus = currentStatus;
        this.channel = channel;
        this.estimatedMinutesRemaining = estimatedMinutesRemaining;
        this.progressTimeline = progressTimeline;
        this.lastUpdated = lastUpdated;
    }

    public String getOrderNumber() {
        return orderNumber;
    }

    public void setOrderNumber(String orderNumber) {
        this.orderNumber = orderNumber;
    }

    public OrderStatus getCurrentStatus() {
        return currentStatus;
    }

    public void setCurrentStatus(OrderStatus currentStatus) {
        this.currentStatus = currentStatus;
    }

    public OrderChannel getChannel() {
        return channel;
    }

    public void setChannel(OrderChannel channel) {
        this.channel = channel;
    }

    public Integer getEstimatedMinutesRemaining() {
        return estimatedMinutesRemaining;
    }

    public void setEstimatedMinutesRemaining(Integer estimatedMinutesRemaining) {
        this.estimatedMinutesRemaining = estimatedMinutesRemaining;
    }

    public List<String> getProgressTimeline() {
        return progressTimeline;
    }

    public void setProgressTimeline(List<String> progressTimeline) {
        this.progressTimeline = progressTimeline;
    }

    public LocalDateTime getLastUpdated() {
        return lastUpdated;
    }

    public void setLastUpdated(LocalDateTime lastUpdated) {
        this.lastUpdated = lastUpdated;
    }
}

