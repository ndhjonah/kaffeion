package com.kaffeion.service;

import com.kaffeion.domain.MenuItem;
import com.kaffeion.domain.RecipeLine;
import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Recipes {
    private Recipes() {}

    // cost of one portion
    public static BigDecimal cost(MenuItem m) {
        BigDecimal sum = BigDecimal.ZERO;
        for (RecipeLine l : m.recipe) {
            sum = sum.add(l.quantity.multiply(l.ingredient.costPerUnit));
        }
        return sum.setScale(2, RoundingMode.HALF_UP);
    }

    // portions the current stock allows, null if there is no recipe
    public static Integer canMake(MenuItem m) {
        if (m.recipe.isEmpty()) return null;
        BigDecimal min = null;
        for (RecipeLine l : m.recipe) {
            BigDecimal n = l.ingredient.stock.divide(l.quantity, 0, RoundingMode.FLOOR);
            if (min == null || n.compareTo(min) < 0) min = n;
        }
        return min == null ? null : Math.max(0, min.intValue());
    }
}
