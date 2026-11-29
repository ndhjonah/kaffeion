package com.kaffeion.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "employees")
public class Employee {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false)
    public String name;
    @Enumerated(EnumType.STRING)
    public EmployeeRole role = EmployeeRole.WAITER;
    public String phone;
    @Column(precision = 12, scale = 2)
    public BigDecimal hourlyRate = BigDecimal.ZERO;
    public boolean active = true;
    public Instant clockedInAt;
}
