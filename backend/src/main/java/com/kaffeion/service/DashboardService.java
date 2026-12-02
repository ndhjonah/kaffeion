package com.kaffeion.service;

import com.kaffeion.domain.*;
import com.kaffeion.repo.*;
import com.kaffeion.web.Dtos.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Works out everything the dashboard and reports show, so the frontend only has to draw it.
@Service
public class DashboardService {
    private final OrderRepository orders;
    private final DiningTableRepository tables;
    private final IngredientRepository ingredients;
    private final EmployeeRepository employees;
    private final MenuItemRepository menu;

    public DashboardService(OrderRepository orders, DiningTableRepository tables, IngredientRepository ingredients,
                            EmployeeRepository employees, MenuItemRepository menu) {
        this.orders = orders;
        this.tables = tables;
        this.ingredients = ingredients;
        this.employees = employees;
        this.menu = menu;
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
        int margin = percent(profit, revenue);

        long open = orders.countByStatusIn(OrderService.ACTIVE);
        long pending = orders.countByStatusIn(List.of(OrderStatus.NEW, OrderStatus.PREPARING));
        long ready = orders.countByStatus(OrderStatus.READY);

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

        // what each dish and each category earned from today's orders
        Map<Long, String> categoryOf = new HashMap<>();
        for (MenuItem m : menu.findAll()) categoryOf.put(m.id, m.category.name);
        Map<String, BigDecimal> perItem = new HashMap<>();
        Map<String, BigDecimal> perCategory = new HashMap<>();
        for (Order o : today) {
            for (OrderItem i : o.items) {
                BigDecimal amount = i.unitPrice.multiply(BigDecimal.valueOf(i.quantity));
                perItem.merge(i.name, amount, BigDecimal::add);
                perCategory.merge(categoryOf.getOrDefault(i.menuItemId, "Other"), amount, BigDecimal::add);
            }
        }
        List<ItemEarning> earnings = perItem.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .limit(7).map(e -> new ItemEarning(e.getKey(), e.getValue())).toList();
        BigDecimal categoryTotal = perCategory.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        List<CategorySales> categories = perCategory.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .map(e -> new CategorySales(e.getKey(), e.getValue(), percent(e.getValue(), categoryTotal))).toList();

        var allTables = tables.findAll();
        long occupied = allTables.stream().filter(t -> t.status == TableStatus.OCCUPIED).count();
        int fill = allTables.isEmpty() ? 0 : (int) Math.round(occupied * 100.0 / allTables.size());
        long low = ingredients.findAll().stream().filter(i -> "LOW".equals(InventoryService.level(i))).count();
        long onShift = employees.findAll().stream().filter(e -> e.active && e.clockedInAt != null).count();
        List<OrderView> recent = orders.findTop5ByOrderByCreatedAtDesc().stream().map(OrderService::view).toList();

        return new Stats(revenue, profit, margin, today.size(), open, pending, ready, occupied, allTables.size(),
                fill, low, onShift, top, byHour, waiters, earnings, categories, recent);
    }

    private static int percent(BigDecimal part, BigDecimal whole) {
        if (whole.signum() <= 0) return 0;
        return part.multiply(BigDecimal.valueOf(100)).divide(whole, 0, RoundingMode.HALF_UP).intValue();
    }
}
