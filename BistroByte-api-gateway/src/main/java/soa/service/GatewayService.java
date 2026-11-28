package soa.service;

import org.springframework.stereotype.Service;

@Service
public class GatewayService {

    public String getGatewayStatus() {
        return "BistroByte API Gateway is operational";
    }
}

