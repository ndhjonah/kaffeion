package com.kaffeion.service;

import com.kaffeion.domain.*;
import com.kaffeion.repo.*;
import com.kaffeion.web.Dtos.*;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// The bell: new orders and food ready to serve (both go to the kitchen), then low stock.
@Service
public class AlertService {
    private final OrderRepository orders;
    private final IngredientRepository ingredients;

    public AlertService(OrderRepository orders, IngredientRepository ingredients) {
        this.orders = orders;
        this.ingredients = ingredients;
    }

    @Transactional(readOnly = true)
    public AlertsView alerts() {
        List<AlertView> items = new ArrayList<>();

        for (Order o : orders.findByStatusInOrderByCreatedAtDesc(List.of(OrderStatus.NEW, OrderStatus.READY))) {
            String where = o.table == null ? "Takeaway" : o.table.name;
            if (o.status == OrderStatus.NEW) {
                int count = o.items.stream().mapToInt(i -> i.quantity).sum();
                items.add(new AlertView("ORDER", "New order #" + o.id,
                        where + " · " + count + (count == 1 ? " item" : " items"), "/kitchen"));
            } else {
                items.add(new AlertView("READY", "Order #" + o.id + " is ready",
                        where + " is waiting to be served", "/kitchen"));
            }
        }
        int kitchen = items.size();

        for (Ingredient i : ingredients.findAll()) {
            if ("LOW".equals(InventoryService.level(i))) {
                items.add(new AlertView("STOCK", i.name + " is running low",
                        i.stock.stripTrailingZeros().toPlainString() + " " + i.unit + " left", "/inventory"));
            }
        }
        return new AlertsView(items.size(), kitchen, items);
    }
}
