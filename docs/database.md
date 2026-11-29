# Database

The tables are created by Hibernate when the backend starts, so the only thing to do by hand is create the `kaffeion` database.

| Table | What it holds |
| --- | --- |
| `categories` | menu groups, like Coffee or Pastry |
| `menu_items` | name, price, category, photo link, whether it is cooked or ready-made, and whether it is on sale |
| `recipe_lines` | one ingredient and amount for a menu item |
| `ingredients` | stock on hand, reorder level and average cost per unit |
| `purchases` | stock bought, with the total paid and the supplier |
| `waste_log` | stock written off, with a reason |
| `dining_tables` | name, seats and status |
| `orders` | table, waiter, type, status and time |
| `order_items` | what was ordered, with the price and cost at that moment |
| `employees` | role, hourly pay and whether they are clocked in |
| `attendance` | one row per shift, with clock in and clock out times |

Two things to know:

- Order items store their own price and cost. If you change a menu price later, old orders and past profit stay the same.
- Stock lives on `ingredients`. Placing an order subtracts from it using the recipe, and cancelling an order that was never started adds it back.

`ddl-auto=update` is fine while developing. Before using this for real, switch to migrations (Flyway or Liquibase) and set it to `validate`.
