# API

Everything is under `http://localhost:8080/api` and uses JSON.

## Menu

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/categories` | list categories |
| GET | `/menu` | list dishes with cost, margin and portions left |
| POST | `/menu` | add a dish |
| PUT | `/menu/{id}` | edit a dish |
| PUT | `/menu/{id}/recipe` | replace a dish's recipe, e.g. `[{"ingredientId": 1, "quantity": 18}]` |
| DELETE | `/menu/{id}` | delete a dish |

## Tables

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/tables` | list tables |
| POST | `/tables` | add a table |
| PATCH | `/tables/{id}/status` | set `AVAILABLE`, `OCCUPIED` or `RESERVED` |

## Orders

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/orders?status=&page=&size=` | one page of orders, newest first, with the count for every status |
| GET | `/orders/active` | orders still in progress (pending, preparing, ready, served) |
| POST | `/orders` | place an order |
| PATCH | `/orders/{id}/status` | move an order to its next status |

`status` is optional. `size` defaults to 15 and is capped at 50. The response looks like `{ items, total, page, size, counts }`.

Each order also carries `waitMinutes` and an `urgency` (`OK`, `WARN`, `HOT`, or `CALM` once it is cooked), worked out by the server.

Placing an order:

```json
{
  "type": "DINE_IN",
  "tableId": 3,
  "waiterId": 2,
  "items": [{ "menuItemId": 5, "quantity": 2 }]
}
```

`type` is `DINE_IN` or `TAKEAWAY` (takeaway needs no `tableId`). Statuses go `NEW`, `PREPARING`, `READY`, `SERVED`, `PAID`, or `CANCELLED`. An order with only ready-made items starts at `READY`.

## Inventory

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/ingredients` | list ingredients, each with a stock `level` (`LOW`, `MID`, `OK`) and a fill `percent` |
| GET | `/inventory/summary` | the shopping list (what to buy and what it costs) and spending over the last 7 days |
| POST | `/ingredients` | add an ingredient |
| PUT | `/ingredients/{id}` | edit an ingredient |
| GET | `/purchases` | recent purchases |
| POST | `/purchases` | record a purchase (adds stock and updates the average cost) |
| GET | `/waste` | recent waste entries |
| POST | `/waste` | log waste (takes stock off) |

## Staff

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/employees` | list staff with hours and pay this week |
| GET | `/employees/summary` | how many are on shift, total hours and labour cost this week |
| POST | `/employees` | add an employee |
| PUT | `/employees/{id}` | edit an employee |
| POST | `/employees/{id}/clock-in` | start a shift |
| POST | `/employees/{id}/clock-out` | end a shift |

## Dashboard, alerts and settings

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/stats` | everything the dashboard and reports draw: revenue, profit and margin, sales by hour, best sellers, earnings per dish, sales per category, waiter totals and the latest orders |
| GET | `/alerts` | the bell: new orders and ready food (they point to the kitchen), then low stock |
| GET | `/settings` | restaurant name, tagline, greeting name, dashboard photo and notice |
| PUT | `/settings` | save those settings |

## Errors

When something is refused, the response has a `detail` field with a message you can show to staff, for example `Not enough Milk in stock for this order`.
