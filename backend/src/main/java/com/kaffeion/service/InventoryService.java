package com.kaffeion.service;

import com.kaffeion.domain.*;
import com.kaffeion.repo.*;
import com.kaffeion.web.Dtos.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class InventoryService {
    private final IngredientRepository ingredients;
    private final PurchaseRepository purchases;
    private final WasteRepository waste;

    public InventoryService(IngredientRepository i, PurchaseRepository p, WasteRepository w) {
        this.ingredients = i;
        this.purchases = p;
        this.waste = w;
    }

    // LOW at or under the reorder level, MID up to 1.5 times it, OK above that
    public static String level(Ingredient i) {
        if (i.stock.compareTo(i.reorderLevel) <= 0) return "LOW";
        if (i.stock.compareTo(i.reorderLevel.multiply(new BigDecimal("1.5"))) <= 0) return "MID";
        return "OK";
    }

    public static IngredientView view(Ingredient i) {
        BigDecimal full = i.reorderLevel.multiply(BigDecimal.valueOf(3)).max(BigDecimal.ONE);
        int percent = i.stock.multiply(BigDecimal.valueOf(100)).divide(full, 0, RoundingMode.HALF_UP).intValue();
        return new IngredientView(i.id, i.name, i.unit, i.stock, i.reorderLevel, i.costPerUnit,
                level(i), Math.min(100, Math.max(3, percent)));
    }

    @Transactional(readOnly = true)
    public List<IngredientView> list() {
        return ingredients.findAll().stream().sorted(Comparator.comparing(i -> i.name.toLowerCase()))
                .map(InventoryService::view).toList();
    }

    // what to buy: low items topped up to three times their reorder level, plus the last week's spending
    @Transactional(readOnly = true)
    public InventorySummary summary() {
        List<ShoppingItem> shopping = ingredients.findAll().stream()
                .filter(i -> "LOW".equals(level(i)))
                .sorted(Comparator.comparing(i -> i.name.toLowerCase()))
                .map(i -> {
                    BigDecimal buy = i.reorderLevel.multiply(BigDecimal.valueOf(3)).subtract(i.stock).max(BigDecimal.ZERO);
                    return new ShoppingItem(i.id, i.name, i.unit, i.stock, buy, buy.multiply(i.costPerUnit));
                }).toList();
        BigDecimal total = shopping.stream().map(ShoppingItem::cost).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal week = purchases.findByCreatedAtAfter(Instant.now().minus(7, ChronoUnit.DAYS)).stream()
                .map(p -> p.totalCost).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new InventorySummary(shopping, total, week);
    }

    @Transactional
    public IngredientView save(Long id, IngredientReq r) {
        Ingredient i = id == null ? new Ingredient() : find(id);
        i.name = r.name().trim();
        i.unit = r.unit().trim();
        i.stock = r.stock();
        i.reorderLevel = r.reorderLevel();
        i.costPerUnit = r.costPerUnit();
        return view(ingredients.save(i));
    }

    @Transactional
    public PurchaseView buy(PurchaseReq r) {
        Ingredient i = find(r.ingredientId());
        // weighted average of the old stock and this purchase
        BigDecimal oldValue = i.stock.multiply(i.costPerUnit);
        BigDecimal newStock = i.stock.add(r.quantity());
        i.costPerUnit = oldValue.add(r.totalCost()).divide(newStock, 4, RoundingMode.HALF_UP);
        i.stock = newStock;

        Purchase p = new Purchase();
        p.ingredient = i;
        p.quantity = r.quantity();
        p.totalCost = r.totalCost();
        p.supplier = r.supplier();
        return view(purchases.save(p));
    }

    @Transactional(readOnly = true)
    public List<PurchaseView> recentPurchases() {
        return purchases.findTop50ByOrderByCreatedAtDesc().stream().map(InventoryService::view).toList();
    }

    @Transactional
    public WasteView logWaste(WasteReq r) {
        Ingredient i = find(r.ingredientId());
        if (i.stock.compareTo(r.quantity()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You only have " + i.stock.stripTrailingZeros().toPlainString() + " " + i.unit + " of " + i.name);
        }
        i.stock = i.stock.subtract(r.quantity());
        WasteLog w = new WasteLog();
        w.ingredient = i;
        w.quantity = r.quantity();
        w.reason = r.reason();
        return view(waste.save(w));
    }

    @Transactional(readOnly = true)
    public List<WasteView> recentWaste() {
        return waste.findTop50ByOrderByCreatedAtDesc().stream().map(InventoryService::view).toList();
    }

    private Ingredient find(Long id) {
        return ingredients.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Ingredient not found"));
    }

    private static PurchaseView view(Purchase p) {
        return new PurchaseView(p.id, p.ingredient.id, p.ingredient.name, p.ingredient.unit,
                p.quantity, p.totalCost, p.supplier, p.createdAt);
    }

    private static WasteView view(WasteLog w) {
        return new WasteView(w.id, w.ingredient.id, w.ingredient.name, w.ingredient.unit,
                w.quantity, w.reason, w.createdAt);
    }
}
