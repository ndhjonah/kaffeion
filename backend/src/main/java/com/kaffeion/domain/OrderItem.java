package com.kaffeion.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "order_items")
public class OrderItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @ManyToOne(optional = false)
    public Order order;
    public Long menuItemId;
    public String name;
    @Column(precision = 12, scale = 2)
    public BigDecimal unitPrice;
    @Column(precision = 12, scale = 2)
    public BigDecimal unitCost;
    public Boolean needsCooking = true;
    public int quantity;

    public boolean cooks() { return needsCooking == null || needsCooking; }
}
