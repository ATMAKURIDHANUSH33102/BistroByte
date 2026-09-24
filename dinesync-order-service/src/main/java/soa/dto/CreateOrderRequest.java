package soa.dto;

import soa.entity.OrderChannel;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public class CreateOrderRequest {

    @NotNull(message = "Order channel is required (DINE_IN, TAKEAWAY, DELIVERY)")
    private OrderChannel channel;

    @NotEmpty(message = "Order must contain at least one item")
    @Valid
    private List<OrderItemRequest> items;

    private Integer tableNumber;

    private String deliveryAddress;

    private String specialInstructions;

    public CreateOrderRequest() {
    }

    public CreateOrderRequest(OrderChannel channel, List<OrderItemRequest> items, Integer tableNumber, String deliveryAddress, String specialInstructions) {
        this.channel = channel;
        this.items = items;
        this.tableNumber = tableNumber;
        this.deliveryAddress = deliveryAddress;
        this.specialInstructions = specialInstructions;
    }

    public OrderChannel getChannel() {
        return channel;
    }

    public void setChannel(OrderChannel channel) {
        this.channel = channel;
    }

    public List<OrderItemRequest> getItems() {
        return items;
    }

    public void setItems(List<OrderItemRequest> items) {
        this.items = items;
    }

    public Integer getTableNumber() {
        return tableNumber;
    }

    public void setTableNumber(Integer tableNumber) {
        this.tableNumber = tableNumber;
    }

    public String getDeliveryAddress() {
        return deliveryAddress;
    }

    public void setDeliveryAddress(String deliveryAddress) {
        this.deliveryAddress = deliveryAddress;
    }

    public String getSpecialInstructions() {
        return specialInstructions;
    }

    public void setSpecialInstructions(String specialInstructions) {
        this.specialInstructions = specialInstructions;
    }
}

