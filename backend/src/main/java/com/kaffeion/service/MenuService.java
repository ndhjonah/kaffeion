package com.kaffeion.service;

import com.kaffeion.domain.*;
import com.kaffeion.repo.*;
import com.kaffeion.web.Dtos.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MenuService {
    private final MenuItemRepository items;
    private final CategoryRepository categories;
    private final IngredientRepository ingredients;

    public MenuService(MenuItemRepository items, CategoryRepository categories, IngredientRepository ingredients) {
        this.items = items;
        this.categories = categories;
        this.ingredients = ingredients;
    }

    @Transactional(readOnly = true)
    public List<MenuView> list() {
        return items.findAll().stream().sorted(Comparator.comparing(m -> m.id)).map(MenuService::view).toList();
    }

    @Transactional
    public MenuView create(MenuItemReq r) { return view(items.save(apply(new MenuItem(), r))); }

    @Transactional
    public MenuView update(Long id, MenuItemReq r) { return view(items.save(apply(find(id), r))); }

    @Transactional
    public void delete(Long id) { items.deleteById(id); }

    @Transactional
    public MenuView setRecipe(Long id, List<RecipeLineReq> lines) {
        MenuItem m = find(id);
        m.recipe.clear();
        for (RecipeLineReq r : lines) {
            RecipeLine l = new RecipeLine();
            l.menuItem = m;
            l.ingredient = ingredients.findById(r.ingredientId()).orElseThrow(() ->
                    new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ingredient not found"));
            l.quantity = r.quantity();
            m.recipe.add(l);
        }
        return view(items.save(m));
    }

    private MenuItem find(Long id) {
        return items.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Menu item not found"));
    }

    private MenuItem apply(MenuItem m, MenuItemReq r) {
        m.name = r.name();
        m.description = r.description();
        m.imageUrl = r.imageUrl() == null || r.imageUrl().isBlank() ? null : r.imageUrl().trim();
        m.price = r.price();
        m.available = r.available();
        m.needsCooking = r.needsCooking();
        m.category = categories.findById(r.categoryId()).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category not found"));
        return m;
    }

    public static MenuView view(MenuItem m) {
        Integer can = Recipes.canMake(m);
        BigDecimal cost = Recipes.cost(m);
        Integer margin = m.recipe.isEmpty() || m.price.signum() <= 0 ? null
                : m.price.subtract(cost).multiply(BigDecimal.valueOf(100))
                        .divide(m.price, 0, RoundingMode.HALF_UP).intValue();
        return new MenuView(m.id, m.name, m.description, m.imageUrl, m.price, m.category, m.available, m.cooks(),
                m.recipe.stream().map(l -> new RecipeLineView(l.ingredient.id, l.ingredient.name,
                        l.ingredient.unit, l.quantity)).toList(),
                cost, margin, can, !m.available || (can != null && can <= 0));
    }
}
