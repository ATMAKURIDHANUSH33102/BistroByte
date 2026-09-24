package soa.service;

import org.springframework.stereotype.Service;

@Service
public class GatewayService {

    public String getGatewayStatus() {
        return "DineSync API Gateway is operational";
    }
}

