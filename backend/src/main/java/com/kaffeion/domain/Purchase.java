package com.kaffeion.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "purchases")
public class Purchase {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    public Ingredient ingredient;
    @Column(precision = 14, scale = 3)
    public BigDecimal quantity;
    @Column(precision = 14, scale = 2)
    public BigDecimal totalCost;
    public String supplier;
    public Instant createdAt = Instant.now();
}
