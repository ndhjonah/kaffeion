package com.kaffeion.service;

import com.kaffeion.domain.*;
import com.kaffeion.repo.*;
import com.kaffeion.web.Dtos.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {
    private final OrderRepository orders;
    private final DiningTableRepository tables;
    private final IngredientRepository ingredients;
    private final EmployeeRepository employees;

    public DashboardService(OrderRepository orders, DiningTableRepository tables,
                            IngredientRepository ingredients, EmployeeRepository employees) {
        this.orders = orders;
        this.tables = tables;
        this.ingredients = ingredients;
        this.employees = employees;
    }

    @Transactional(readOnly = true)
    public Stats stats() {
        ZoneId zone = ZoneId.systemDefault();
        var start = LocalDate.now().atStartOfDay(zone).toInstant();
        List<Order> today = orders.findByCreatedAtAfter(start).stream()
                .filter(o -> o.status != OrderStatus.CANCELLED).toList();
        List<Order> paid = today.stream().filter(o -> o.status == OrderStatus.PAID).toList();

        BigDecimal revenue = paid.stream().map(Order::total).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal profit = paid.stream().map(Order::profit).reduce(BigDecimal.ZERO, BigDecimal::add);
        long open = today.stream().filter(o -> OrderService.ACTIVE.contains(o.status)).count();

        Map<String, Long> byItem = today.stream().flatMap(o -> o.items.stream())
                .collect(Collectors.groupingBy(i -> i.name, Collectors.summingLong(i -> i.quantity)));
        List<TopItem> top = byItem.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue(Comparator.reverseOrder()))
                .limit(5).map(e -> new TopItem(e.getKey(), e.getValue())).toList();

        BigDecimal[] hourly = new BigDecimal[24];
        for (int h = 0; h < 24; h++) hourly[h] = BigDecimal.ZERO;
        for (Order o : paid) {
            int h = o.createdAt.atZone(zone).getHour();
            hourly[h] = hourly[h].add(o.total());
        }
        List<HourSales> byHour = new ArrayList<>();
        for (int h = 0; h < 24; h++) byHour.add(new HourSales(h, hourly[h]));

        List<WaiterSales> waiters = paid.stream().filter(o -> o.waiter != null)
                .collect(Collectors.groupingBy(o -> o.waiter.name)).entrySet().stream()
                .map(e -> new WaiterSales(e.getKey(), e.getValue().size(),
                        e.getValue().stream().map(Order::total).reduce(BigDecimal.ZERO, BigDecimal::add)))
                .sorted(Comparator.comparing(WaiterSales::amount).reversed())
                .limit(5).toList();

        var allTables = tables.findAll();
        long occupied = allTables.stream().filter(t -> t.status == TableStatus.OCCUPIED).count();
        long low = ingredients.findAll().stream().filter(i -> i.stock.compareTo(i.reorderLevel) <= 0).count();
        long onShift = employees.findAll().stream().filter(e -> e.active && e.clockedInAt != null).count();

        return new Stats(revenue, profit, today.size(), open, occupied, allTables.size(),
                low, onShift, top, byHour, waiters);
    }
}
