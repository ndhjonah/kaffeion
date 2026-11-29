package com.kaffeion.service;

import com.kaffeion.domain.*;
import com.kaffeion.repo.*;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

// Starter data for an empty database. Each part checks its own table.
@Component
public class DataSeeder implements CommandLineRunner {
    private final CategoryRepository categories;
    private final MenuItemRepository items;
    private final DiningTableRepository tables;
    private final IngredientRepository ingredients;
    private final EmployeeRepository employees;

    public DataSeeder(CategoryRepository c, MenuItemRepository i, DiningTableRepository t,
                      IngredientRepository ing, EmployeeRepository emp) {
        this.categories = c;
        this.items = i;
        this.tables = t;
        this.ingredients = ing;
        this.employees = emp;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (categories.count() == 0) seedMenuAndTables();
        if (ingredients.count() == 0) seedInventoryAndRecipes();
        if (employees.count() == 0) seedStaff();
    }

    private void seedMenuAndTables() {
        Category coffee = categories.save(new Category("Coffee"));
        Category food = categories.save(new Category("Kitchen"));
        Category sweet = categories.save(new Category("Pastry"));
        Category drinks = categories.save(new Category("Cold drinks"));

        add("Espresso", "Double shot", 6000, coffee);
        add("Cappuccino", "Steamed milk, thick foam", 9000, coffee);
        add("Café latte", "Smooth and milky", 10000, coffee);
        add("Chicken club sandwich", "Toasted, with fries", 22000, food);
        add("Beef burger", "Cheddar, pickles, house sauce", 28000, food);
        add("Veggie omelette", "Three eggs, seasonal vegetables", 15000, food);
        add("Chocolate croissant", "Baked this morning", 8000, sweet);
        add("Cheesecake slice", "Passion fruit topping", 14000, sweet);
        add("Fresh mango juice", "No added sugar", 7000, drinks);
        add("Iced tea", "Lemon and mint", 5000, drinks);

        for (int n = 1; n <= 8; n++) {
            DiningTable t = new DiningTable();
            t.name = "Table " + n;
            t.seats = n <= 4 ? 2 : 4;
            tables.save(t);
        }
    }

    private void seedInventoryAndRecipes() {
        Map<String, Ingredient> ing = new HashMap<>();
        ing("Coffee beans", "g", 5000, 1000, 45, ing);
        ing("Milk", "ml", 20000, 4000, 2.5, ing);
        ing("Bread slices", "pcs", 60, 15, 700, ing);
        ing("Chicken breast", "g", 6000, 1500, 12, ing);
        ing("Beef patties", "pcs", 40, 10, 4500, ing);
        ing("Burger buns", "pcs", 40, 10, 900, ing);
        ing("Cheddar slices", "pcs", 80, 20, 600, ing);
        ing("Eggs", "pcs", 120, 30, 600, ing);
        ing("Mixed vegetables", "g", 5000, 1000, 4, ing);
        ing("Potatoes", "g", 8000, 2000, 3, ing);
        ing("Chocolate croissants (bought in)", "pcs", 24, 8, 5000, ing);
        ing("Cheesecake slices (bought in)", "pcs", 16, 6, 8000, ing);
        ing("Mangoes", "pcs", 40, 10, 800, ing);
        ing("Tea bags", "pcs", 200, 50, 100, ing);
        ing("Lemons", "pcs", 30, 8, 300, ing);
        ing("Sugar", "g", 4000, 800, 4, ing);

        Map<String, MenuItem> menu = new HashMap<>();
        items.findAll().forEach(m -> menu.put(m.name, m));

        recipe(menu, "Espresso", true, ing, "Coffee beans", 18);
        recipe(menu, "Cappuccino", true, ing, "Coffee beans", 18, "Milk", 120);
        recipe(menu, "Café latte", true, ing, "Coffee beans", 18, "Milk", 200);
        recipe(menu, "Chicken club sandwich", true, ing, "Bread slices", 3, "Chicken breast", 120, "Cheddar slices", 1, "Potatoes", 150);
        recipe(menu, "Beef burger", true, ing, "Burger buns", 1, "Beef patties", 1, "Cheddar slices", 1, "Potatoes", 150);
        recipe(menu, "Veggie omelette", true, ing, "Eggs", 3, "Mixed vegetables", 100);
        // ready-made, no cooking needed
        recipe(menu, "Chocolate croissant", false, ing, "Chocolate croissants (bought in)", 1);
        recipe(menu, "Cheesecake slice", false, ing, "Cheesecake slices (bought in)", 1);
        recipe(menu, "Fresh mango juice", false, ing, "Mangoes", 2);
        recipe(menu, "Iced tea", false, ing, "Tea bags", 1, "Lemons", 0.25, "Sugar", 10);
    }

    private void seedStaff() {
        staff("Amina", EmployeeRole.MANAGER, "0700 000 001", 6000);
        staff("Brian", EmployeeRole.CHEF, "0700 000 002", 4500);
        staff("Grace", EmployeeRole.WAITER, "0700 000 003", 2500);
        staff("Peter", EmployeeRole.WAITER, "0700 000 004", 2500);
        staff("Sarah", EmployeeRole.BARISTA, "0700 000 005", 3000);
    }

    private void add(String name, String desc, long price, Category cat) {
        MenuItem m = new MenuItem();
        m.name = name;
        m.description = desc;
        m.price = BigDecimal.valueOf(price);
        m.category = cat;
        items.save(m);
    }

    private void ing(String name, String unit, double stock, double reorder, double cost, Map<String, Ingredient> map) {
        Ingredient i = new Ingredient();
        i.name = name;
        i.unit = unit;
        i.stock = BigDecimal.valueOf(stock);
        i.reorderLevel = BigDecimal.valueOf(reorder);
        i.costPerUnit = BigDecimal.valueOf(cost);
        map.put(name, ingredients.save(i));
    }

    private void recipe(Map<String, MenuItem> menu, String item, boolean cooks,
                        Map<String, Ingredient> ing, Object... pairs) {
        MenuItem m = menu.get(item);
        if (m == null) return;
        m.needsCooking = cooks;
        for (int k = 0; k < pairs.length; k += 2) {
            RecipeLine l = new RecipeLine();
            l.menuItem = m;
            l.ingredient = ing.get((String) pairs[k]);
            l.quantity = BigDecimal.valueOf(((Number) pairs[k + 1]).doubleValue());
            m.recipe.add(l);
        }
        items.save(m);
    }

    private void staff(String name, EmployeeRole role, String phone, long rate) {
        Employee e = new Employee();
        e.name = name;
        e.role = role;
        e.phone = phone;
        e.hourlyRate = BigDecimal.valueOf(rate);
        employees.save(e);
    }
}
