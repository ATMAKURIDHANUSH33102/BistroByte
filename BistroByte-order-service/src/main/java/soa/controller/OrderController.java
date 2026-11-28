package soa.controller;

import soa.dto.*;
import soa.entity.OrderChannel;
import soa.entity.OrderStatus;
import soa.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<OrderResponse> createOrder(
            @Valid @RequestBody CreateOrderRequest request,
            Authentication authentication) {
        String username = authentication != null ? authentication.getName() : "anonymous";
        String role = extractRole(authentication);
        OrderResponse response = orderService.createOrder(request, username, role);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<OrderResponse>> getOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) OrderChannel channel,
            Authentication authentication) {
        String username = authentication.getName();
        String role = extractRole(authentication);

        List<OrderResponse> orders = orderService.getOrders(username, role, status, channel);
        return ResponseEntity.ok(orders);
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getOrderById(
            @PathVariable Long id,
            Authentication authentication) {
        String username = authentication.getName();
        String role = extractRole(authentication);

        OrderResponse order = orderService.getOrderById(id, username, role);
        return ResponseEntity.ok(order);
    }

    @GetMapping("/number/{orderNumber}")
    public ResponseEntity<OrderResponse> getOrderByNumber(
            @PathVariable String orderNumber,
            Authentication authentication) {
        String username = authentication.getName();
        String role = extractRole(authentication);

        OrderResponse order = orderService.getOrderByOrderNumber(orderNumber, username, role);
        return ResponseEntity.ok(order);
    }

    @GetMapping("/{id}/track")
    public ResponseEntity<OrderTrackingResponse> trackOrder(
            @PathVariable Long id,
            Authentication authentication) {
        String username = authentication.getName();
        String role = extractRole(authentication);

        OrderTrackingResponse tracking = orderService.trackOrder(id, username, role);
        return ResponseEntity.ok(tracking);
    }

    @GetMapping("/track/{orderNumber}")
    public ResponseEntity<OrderTrackingResponse> trackOrderByNumber(@PathVariable String orderNumber) {
        OrderTrackingResponse tracking = orderService.trackOrderByNumber(orderNumber);
        return ResponseEntity.ok(tracking);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {
        OrderResponse response = orderService.updateOrderStatus(id, request.getStatus());
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<OrderResponse> cancelOrder(
            @PathVariable Long id,
            Authentication authentication) {
        String username = authentication.getName();
        String role = extractRole(authentication);

        OrderResponse response = orderService.cancelOrder(id, username, role);
        return ResponseEntity.ok(response);
    }

    private String extractRole(Authentication authentication) {
        if (authentication == null || authentication.getAuthorities() == null) {
            return "CUSTOMER";
        }
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            String auth = authority.getAuthority();
            if (auth.startsWith("ROLE_")) {
                return auth.substring(5);
            }
        }
        return "CUSTOMER";
    }
}

