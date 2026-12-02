package com.kaffeion.service;

import com.kaffeion.domain.*;
import com.kaffeion.repo.*;
import com.kaffeion.web.Dtos.*;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class OrderService {
    public static final Set<OrderStatus> ACTIVE =
            EnumSet.of(OrderStatus.NEW, OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.SERVED);

    private final OrderRepository orders;
    private final MenuItemRepository menu;
    private final DiningTableRepository tables;
    private final IngredientRepository ingredients;
    private final EmployeeRepository employees;

    public OrderService(OrderRepository orders, MenuItemRepository menu, DiningTableRepository tables,
                        IngredientRepository ingredients, EmployeeRepository employees) {
        this.orders = orders;
        this.menu = menu;
        this.tables = tables;
        this.ingredients = ingredients;
        this.employees = employees;
    }

    // orders still in progress, newest first
    @Transactional(readOnly = true)
    public List<OrderView> active() {
        return orders.findByStatusInOrderByCreatedAtDesc(ACTIVE).stream().map(OrderService::view).toList();
    }

    // one page of orders, optionally for a single status, with the count for every status
    @Transactional(readOnly = true)
    public OrderPage page(OrderStatus status, int page, int size) {
        int pageSize = Math.min(Math.max(size, 1), 50);
        int pageNumber = Math.max(page, 0);
        var pageable = PageRequest.of(pageNumber, pageSize);
        Page<Order> result = status == null
                ? orders.findAllByOrderByCreatedAtDesc(pageable)
                : orders.findByStatusOrderByCreatedAtDesc(status, pageable);

        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("ALL", orders.count());
        for (OrderStatus s : OrderStatus.values()) counts.put(s.name(), orders.countByStatus(s));

        return new OrderPage(result.getContent().stream().map(OrderService::view).toList(),
                result.getTotalElements(), pageNumber, pageSize, counts);
    }

    @Transactional
    public OrderView create(CreateOrderReq req) {
        Order o = new Order();
        o.type = req.type() == null ? OrderType.DINE_IN : req.type();
        if (o.type == OrderType.DINE_IN) {
            if (req.tableId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pick a table for dine-in orders");
            }
            DiningTable t = tables.findById(req.tableId()).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Table not found"));
            t.status = TableStatus.OCCUPIED;
            o.table = t;
        }
        if (req.waiterId() != null) {
            o.waiter = employees.findById(req.waiterId()).orElse(null);
        }

        Map<Long, BigDecimal> need = new LinkedHashMap<>();
        boolean anyCooking = false;
        for (OrderItemReq r : req.items()) {
            MenuItem m = menu.findById(r.menuItemId()).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.NOT_FOUND, "Menu item not found"));
            if (!m.available) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, m.name + " is not available right now");
            }
            for (RecipeLine l : m.recipe) {
                need.merge(l.ingredient.id, l.quantity.multiply(BigDecimal.valueOf(r.quantity())), BigDecimal::add);
            }
            OrderItem oi = new OrderItem();
            oi.order = o;
            oi.menuItemId = m.id;
            oi.name = m.name;
            oi.unitPrice = m.price;
            oi.unitCost = Recipes.cost(m);
            oi.needsCooking = m.cooks();
            oi.quantity = r.quantity();
            o.items.add(oi);
            anyCooking |= m.cooks();
        }

        // make sure everything is in stock before taking any
        for (Map.Entry<Long, BigDecimal> e : need.entrySet()) {
            Ingredient ing = ingredients.findById(e.getKey()).orElseThrow();
            if (ing.stock.compareTo(e.getValue()) < 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Not enough " + ing.name + " in stock for this order");
            }
        }
        for (Map.Entry<Long, BigDecimal> e : need.entrySet()) {
            Ingredient ing = ingredients.findById(e.getKey()).orElseThrow();
            ing.stock = ing.stock.subtract(e.getValue());
        }

        // all ready-made items (pastry, drinks) skip the kitchen
        o.status = anyCooking ? OrderStatus.NEW : OrderStatus.READY;
        return view(orders.save(o));
    }

    @Transactional
    public OrderView setStatus(Long id, OrderStatus status) {
        Order o = orders.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        OrderStatus previous = o.status;
        o.status = status;

        // nothing was cooked yet, so put the ingredients back
        if (status == OrderStatus.CANCELLED && previous == OrderStatus.NEW) {
            for (OrderItem oi : o.items) {
                menu.findById(oi.menuItemId).ifPresent(m -> {
                    for (RecipeLine l : m.recipe) {
                        l.ingredient.stock = l.ingredient.stock.add(l.quantity.multiply(BigDecimal.valueOf(oi.quantity)));
                    }
                });
            }
        }

        orders.saveAndFlush(o);
        if (o.table != null && !ACTIVE.contains(status)
                && !orders.existsByTableIdAndStatusIn(o.table.id, ACTIVE)) {
            o.table.status = TableStatus.AVAILABLE;
        }
        return view(o);
    }

    public static OrderView view(Order o) {
        long wait = Math.max(0, Duration.between(o.createdAt, Instant.now()).toMinutes());
        boolean cooking = o.status == OrderStatus.NEW || o.status == OrderStatus.PREPARING;
        String urgency = !cooking ? "CALM" : wait < 8 ? "OK" : wait < 15 ? "WARN" : "HOT";
        return new OrderView(o.id,
                o.table == null ? null : o.table.id,
                o.table == null ? null : o.table.name,
                o.waiter == null ? null : o.waiter.id,
                o.waiter == null ? null : o.waiter.name,
                o.type, o.status, o.createdAt, o.total(), wait, urgency,
                o.items.stream().map(i -> new OrderItemView(i.id, i.name, i.unitPrice, i.quantity, i.cooks())).toList());
    }
}
