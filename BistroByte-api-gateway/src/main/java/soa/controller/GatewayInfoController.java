package soa.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/gateway")
public class GatewayInfoController {

    @GetMapping("/info")
    public ResponseEntity<Map<String, String>> getGatewayInfo() {
        return ResponseEntity.ok(Map.of(
                "service", "BistroByte API Gateway",
                "status", "UP",
                "routes", "/api/users/**, /api/menu/**, /api/orders/**"
        ));
    }
}

