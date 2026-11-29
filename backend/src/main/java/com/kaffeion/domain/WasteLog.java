package com.kaffeion.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "waste_log")
public class WasteLog {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    public Ingredient ingredient;
    @Column(precision = 14, scale = 3)
    public BigDecimal quantity;
    public String reason;
    public Instant createdAt = Instant.now();
}
