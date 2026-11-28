package soa.dto;

import java.math.BigDecimal;

public class LoyaltyBalanceResponse {

    private int points;
    private BigDecimal pointValue;
    private String currency;

    public LoyaltyBalanceResponse() {
    }

    public LoyaltyBalanceResponse(int points, BigDecimal pointValue, String currency) {
        this.points = points;
        this.pointValue = pointValue;
        this.currency = currency;
    }

    public int getPoints() {
        return points;
    }

    public void setPoints(int points) {
        this.points = points;
    }

    public BigDecimal getPointValue() {
        return pointValue;
    }

    public void setPointValue(BigDecimal pointValue) {
        this.pointValue = pointValue;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }
}
