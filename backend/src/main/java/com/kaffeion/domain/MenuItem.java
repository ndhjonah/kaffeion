package com.kaffeion.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "menu_items")
public class MenuItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false)
    public String name;
    @Column(length = 500)
    public String description;
    @Column(length = 500)
    public String imageUrl;
    @Column(nullable = false, precision = 12, scale = 2)
    public BigDecimal price;
    @ManyToOne(optional = false, fetch = FetchType.EAGER)
    public Category category;
    public boolean available = true;
    // nullable so rows from older versions still load; null counts as cooked
    public Boolean needsCooking = true;
    @OneToMany(mappedBy = "menuItem", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    public List<RecipeLine> recipe = new ArrayList<>();

    public boolean cooks() { return needsCooking == null || needsCooking; }
}
