package soa.service;

import soa.dto.MenuItemResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class MenuServiceClient {

    private final RestClient restClient;

    public MenuServiceClient(RestClient.Builder loadBalancedRestClientBuilder) {
        this.restClient = loadBalancedRestClientBuilder
                .baseUrl("http://BISTROBYTE-MENU-SERVICE")
                .build();
    }

    public MenuItemResponse getMenuItem(Long menuItemId) {
        try {
            return restClient.get()
                    .uri("/api/menu/{id}", menuItemId)
                    .retrieve()
                    .body(MenuItemResponse.class);
        } catch (Exception ex) {
            throw new IllegalArgumentException("Menu item with ID " + menuItemId + " could not be retrieved: " + ex.getMessage());
        }
    }
}

