package soa.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import soa.dto.LoyaltyBalanceResponse;
import soa.dto.LoyaltyTransactionResponse;
import soa.service.LoyaltyService;

import java.util.List;

@RestController
@RequestMapping("/api/loyalty")
@PreAuthorize("hasRole('CUSTOMER')")
public class LoyaltyController {

    private final LoyaltyService loyaltyService;

    public LoyaltyController(LoyaltyService loyaltyService) {
        this.loyaltyService = loyaltyService;
    }

    @GetMapping("/me")
    public ResponseEntity<LoyaltyBalanceResponse> getMyLoyaltyBalance(Authentication authentication) {
        return ResponseEntity.ok(loyaltyService.getMyBalance(authentication.getName()));
    }

    @GetMapping("/history")
    public ResponseEntity<List<LoyaltyTransactionResponse>> getMyLoyaltyHistory(Authentication authentication) {
        return ResponseEntity.ok(loyaltyService.getMyHistory(authentication.getName()));
    }
}
