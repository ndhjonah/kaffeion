package com.kaffeion.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "dining_tables")
public class DiningTable {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false, unique = true)
    public String name;
    public int seats = 2;
    @Enumerated(EnumType.STRING)
    public TableStatus status = TableStatus.AVAILABLE;
}
