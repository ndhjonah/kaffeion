package com.kaffeion.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "ingredients")
public class Ingredient {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false, unique = true)
    public String name;
    @Column(nullable = false)
    public String unit;
    @Column(precision = 14, scale = 3)
    public BigDecimal stock = BigDecimal.ZERO;
    @Column(precision = 14, scale = 3)
    public BigDecimal reorderLevel = BigDecimal.ZERO;
    @Column(precision = 14, scale = 4)
    public BigDecimal costPerUnit = BigDecimal.ZERO;
}
