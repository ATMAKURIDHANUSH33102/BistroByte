package soa.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import soa.dto.MenuItemResponse;
import soa.repository.OrderRepository;
import soa.service.MenuServiceClient;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:bistrobyte_order_it;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "eureka.client.enabled=false",
        "spring.cloud.discovery.enabled=false"
})
@AutoConfigureMockMvc
class OrderControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private OrderRepository orderRepository;

    @MockBean
    private MenuServiceClient menuServiceClient;

    @Test
    @WithMockUser(username = "customer1", roles = {"CUSTOMER"})
    void createOrder_validDineInCustomerOrder_returnsCreatedOrderAndPersists() throws Exception {
        when(menuServiceClient.getMenuItem(1L)).thenReturn(
                new MenuItemResponse(1L, "Chicken Biryani", "Classic spiced rice", "MAIN_COURSE", new BigDecimal("280.00"), true, 25)
        );

        String requestBody = """
                {
                  "channel": "DINE_IN",
                  "tableNumber": 5,
                  "chefType": "ITALIAN",
                  "specialInstructions": "Less spicy",
                  "items": [
                    {
                      "menuItemId": 1,
                      "quantity": 2
                    }
                  ]
                }
                """;

        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.orderNumber").isNotEmpty())
                .andExpect(jsonPath("$.customerUsername").value("customer1"))
                .andExpect(jsonPath("$.channel").value("DINE_IN"))
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.chefType").value("ITALIAN"))
                .andExpect(jsonPath("$.tableNumber").value(5))
                .andExpect(jsonPath("$.specialInstructions").value("Less spicy"))
                .andExpect(jsonPath("$.subtotal").value(560.0))
                .andExpect(jsonPath("$.loyaltyPointsRedeemed").value(0))
                .andExpect(jsonPath("$.loyaltyDiscount").value(0))
                .andExpect(jsonPath("$.totalAmount").value(560.0))
                .andExpect(jsonPath("$.items[0].menuItemName").value("Chicken Biryani"))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.items[0].subtotal").value(560.0));

        assertThat(orderRepository.findByCustomerUsername("customer1")).isNotEmpty();
    }
}
