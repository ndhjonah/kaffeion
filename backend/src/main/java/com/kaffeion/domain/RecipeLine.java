package com.kaffeion.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "recipe_lines")
public class RecipeLine {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    public MenuItem menuItem;
    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    public Ingredient ingredient;
    @Column(precision = 14, scale = 3)
    public BigDecimal quantity;
}
