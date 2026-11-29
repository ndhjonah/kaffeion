package com.kaffeion.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @ManyToOne(fetch = FetchType.EAGER)
    public DiningTable table;
    @ManyToOne(fetch = FetchType.EAGER)
    public Employee waiter;
    @Enumerated(EnumType.STRING)
    public OrderType type = OrderType.DINE_IN;
    @Enumerated(EnumType.STRING)
    public OrderStatus status = OrderStatus.NEW;
    public Instant createdAt = Instant.now();
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    public List<OrderItem> items = new ArrayList<>();

    public BigDecimal total() {
        return items.stream()
                .map(i -> i.unitPrice.multiply(BigDecimal.valueOf(i.quantity)))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal profit() {
        return items.stream()
                .map(i -> i.unitPrice.subtract(i.unitCost == null ? BigDecimal.ZERO : i.unitCost)
                        .multiply(BigDecimal.valueOf(i.quantity)))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
