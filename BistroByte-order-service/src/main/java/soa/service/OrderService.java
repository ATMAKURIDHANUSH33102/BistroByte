package soa.service;

import soa.dto.*;
import soa.entity.ChefType;
import soa.entity.Order;
import soa.entity.OrderChannel;
import soa.entity.OrderItem;
import soa.entity.OrderStatus;
import soa.repository.OrderRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final MenuServiceClient menuServiceClient;
    private final LoyaltyService loyaltyService;
    private final Random random = new Random();

    public OrderService(OrderRepository orderRepository,
                        MenuServiceClient menuServiceClient,
                        LoyaltyService loyaltyService) {
        this.orderRepository = orderRepository;
        this.menuServiceClient = menuServiceClient;
        this.loyaltyService = loyaltyService;
    }

    @Transactional
    public OrderResponse createOrder(CreateOrderRequest request, String customerUsername) {
        return createOrder(request, customerUsername, "CUSTOMER");
    }

    @Transactional
    public OrderResponse createOrder(CreateOrderRequest request, String customerUsername, String role) {
        // Channel-specific validations
        if (request.getChannel() == OrderChannel.DINE_IN && request.getTableNumber() == null) {
            throw new IllegalArgumentException("Table number is required for Dine-in orders");
        }
        if (request.getChannel() == OrderChannel.DELIVERY && (request.getDeliveryAddress() == null || request.getDeliveryAddress().isBlank())) {
            throw new IllegalArgumentException("Delivery address is required for Delivery orders");
        }

        String orderNumber = "ORD-" + System.currentTimeMillis() + "-" + (1000 + random.nextInt(9000));
        ChefType chefType = request.getChefType() != null ? request.getChefType() : ChefType.ANY;
        Order order = new Order(
                orderNumber,
                customerUsername,
                request.getChannel(),
                BigDecimal.ZERO,
                request.getTableNumber(),
                request.getDeliveryAddress(),
                request.getSpecialInstructions(),
                chefType
        );

        BigDecimal totalAmount = BigDecimal.ZERO;

        for (OrderItemRequest itemReq : request.getItems()) {
            // Authoritative call to Menu Service
            MenuItemResponse menuItem = menuServiceClient.getMenuItem(itemReq.getMenuItemId());
            if (menuItem == null) {
                throw new IllegalArgumentException("Menu item with ID " + itemReq.getMenuItemId() + " not found");
            }

            // CRITICAL: Sold-out item validation
            if (!menuItem.isAvailable()) {
                throw new IllegalStateException("Menu item '" + menuItem.getName() + "' (ID: " + menuItem.getId() + ") is currently sold out and unavailable for ordering");
            }

            BigDecimal unitPrice = menuItem.getPrice();
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.getQuantity()));

            OrderItem orderItem = new OrderItem(
                    menuItem.getId(),
                    menuItem.getName(),
                    unitPrice,
                    itemReq.getQuantity(),
                    subtotal
            );

            order.addItem(orderItem);
            totalAmount = totalAmount.add(subtotal);
        }

        int requestedPoints = request.getLoyaltyPointsToRedeem() != null ? request.getLoyaltyPointsToRedeem() : 0;
        if (requestedPoints > 0 && !"CUSTOMER".equals(role)) {
            throw new AccessDeniedException("Only customers can redeem loyalty points on their own orders");
        }

        BigDecimal loyaltyDiscount = loyaltyService.validateAndCalculateDiscount(
                customerUsername, requestedPoints, totalAmount);
        BigDecimal finalTotal = totalAmount.subtract(loyaltyDiscount);
        if (finalTotal.compareTo(BigDecimal.ZERO) < 0) {
            finalTotal = BigDecimal.ZERO;
        }

        order.setSubtotal(totalAmount);
        order.setLoyaltyPointsRedeemed(requestedPoints);
        order.setLoyaltyDiscount(loyaltyDiscount);
        order.setTotalAmount(finalTotal);
        order.setLoyaltyPointsAwarded(false);

        Order saved = orderRepository.save(order);
        if (requestedPoints > 0) {
            loyaltyService.recordRedemption(customerUsername, saved, requestedPoints);
        }
        return mapToResponse(saved);
    }

    public List<OrderResponse> getOrders(String username, String role, OrderStatus status, OrderChannel channel) {
        List<Order> orders;

        if ("CUSTOMER".equals(role)) {
            orders = orderRepository.findByCustomerUsername(username);
            if (status != null) {
                orders = orders.stream().filter(o -> o.getStatus() == status).collect(Collectors.toList());
            }
            if (channel != null) {
                orders = orders.stream().filter(o -> o.getChannel() == channel).collect(Collectors.toList());
            }
        } else {
            // STAFF or ADMIN
            if (status != null && channel != null) {
                orders = orderRepository.findByStatusAndChannel(status, channel);
            } else if (status != null) {
                orders = orderRepository.findByStatus(status);
            } else if (channel != null) {
                orders = orderRepository.findByChannel(channel);
            } else {
                orders = orderRepository.findAll();
            }
        }

        return orders.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public OrderResponse getOrderById(Long id, String username, String role) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Order not found with id: " + id));

        if ("CUSTOMER".equals(role) && !order.getCustomerUsername().equals(username)) {
            throw new AccessDeniedException("You do not have permission to view this order");
        }

        return mapToResponse(order);
    }

    public OrderResponse getOrderByOrderNumber(String orderNumber, String username, String role) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new NoSuchElementException("Order not found with number: " + orderNumber));

        if ("CUSTOMER".equals(role) && !order.getCustomerUsername().equals(username)) {
            throw new AccessDeniedException("You do not have permission to view this order");
        }

        return mapToResponse(order);
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long id, OrderStatus newStatus) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Order not found with id: " + id));

        order.setStatus(newStatus);
        if (newStatus == OrderStatus.DELIVERED) {
            loyaltyService.awardPointsForDeliveredOrder(order);
        }
        Order updated = orderRepository.save(order);
        return mapToResponse(updated);
    }

    @Transactional
    public OrderResponse cancelOrder(Long id, String username, String role) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Order not found with id: " + id));

        if ("CUSTOMER".equals(role)) {
            if (!order.getCustomerUsername().equals(username)) {
                throw new AccessDeniedException("You cannot cancel another customer's order");
            }
            if (order.getStatus() != OrderStatus.PLACED) {
                throw new IllegalStateException("Order cannot be cancelled because it is already " + order.getStatus());
            }
        }

        order.setStatus(OrderStatus.CANCELLED);
        Order updated = orderRepository.save(order);
        return mapToResponse(updated);
    }

    public OrderTrackingResponse trackOrder(Long id, String username, String role) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Order not found with id: " + id));

        if ("CUSTOMER".equals(role) && !order.getCustomerUsername().equals(username)) {
            throw new AccessDeniedException("You do not have permission to track this order");
        }

        return buildTrackingResponse(order);
    }

    public OrderTrackingResponse trackOrderByNumber(String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new NoSuchElementException("Order not found with order number: " + orderNumber));

        return buildTrackingResponse(order);
    }

    private OrderTrackingResponse buildTrackingResponse(Order order) {
        List<String> timeline = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("HH:mm:ss");

        timeline.add("[PLACED at " + order.getCreatedAt().format(formatter) + "] Order successfully received by BistroByte");

        int estimatedMinutes = 30;

        switch (order.getStatus()) {
            case PLACED -> estimatedMinutes = 30;
            case CONFIRMED -> {
                timeline.add("[CONFIRMED] Order acknowledged by kitchen team");
                estimatedMinutes = 25;
            }
            case PREPARING -> {
                timeline.add("[CONFIRMED] Order acknowledged by kitchen team");
                timeline.add("[PREPARING] Master chef is preparing your meal fresh");
                estimatedMinutes = 15;
            }
            case READY_FOR_PICKUP -> {
                timeline.add("[CONFIRMED] Order acknowledged by kitchen team");
                timeline.add("[PREPARING] Master chef is preparing your meal fresh");
                timeline.add("[READY_FOR_PICKUP] Order packed and ready at counter/table");
                estimatedMinutes = 2;
            }
            case OUT_FOR_DELIVERY -> {
                timeline.add("[CONFIRMED] Order acknowledged by kitchen team");
                timeline.add("[PREPARING] Master chef is preparing your meal fresh");
                timeline.add("[OUT_FOR_DELIVERY] Rider is en route to: " + order.getDeliveryAddress());
                estimatedMinutes = 10;
            }
            case DELIVERED -> {
                timeline.add("[CONFIRMED] Order acknowledged by kitchen team");
                timeline.add("[PREPARING] Master chef is preparing your meal fresh");
                timeline.add("[COMPLETED] Order delivered / fulfilled. Enjoy your meal!");
                estimatedMinutes = 0;
            }
            case CANCELLED -> {
                timeline.add("[CANCELLED] Order was cancelled.");
                estimatedMinutes = 0;
            }
        }

        return new OrderTrackingResponse(
                order.getOrderNumber(),
                order.getStatus(),
                order.getChannel(),
                estimatedMinutes,
                timeline,
                order.getUpdatedAt()
        );
    }

    private OrderResponse mapToResponse(Order order) {
        List<OrderItemResponse> itemResponses = order.getItems().stream()
                .map(item -> new OrderItemResponse(
                        item.getId(),
                        item.getMenuItemId(),
                        item.getMenuItemName(),
                        item.getUnitPrice(),
                        item.getQuantity(),
                        item.getSubtotal()
                ))
                .collect(Collectors.toList());

        ChefType chefType = order.getChefType() != null ? order.getChefType() : ChefType.ANY;
        BigDecimal subtotal = order.getSubtotal() != null ? order.getSubtotal() : order.getTotalAmount();
        int loyaltyPointsRedeemed = order.getLoyaltyPointsRedeemed() != null ? order.getLoyaltyPointsRedeemed() : 0;
        BigDecimal loyaltyDiscount = order.getLoyaltyDiscount() != null ? order.getLoyaltyDiscount() : BigDecimal.ZERO;

        OrderResponse response = new OrderResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getCustomerUsername(),
                order.getChannel(),
                order.getStatus(),
                chefType,
                order.getTotalAmount(),
                order.getTableNumber(),
                order.getDeliveryAddress(),
                order.getSpecialInstructions(),
                itemResponses,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
        response.setSubtotal(subtotal);
        response.setLoyaltyPointsRedeemed(loyaltyPointsRedeemed);
        response.setLoyaltyDiscount(loyaltyDiscount);
        return response;
    }
}

