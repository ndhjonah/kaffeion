# API

Everything is under `http://localhost:8080/api` and uses JSON.

## Menu

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/categories` | list categories |
| GET | `/menu` | list dishes with cost and portions left |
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
| GET | `/orders` | the latest 100 orders |
| POST | `/orders` | place an order |
| PATCH | `/orders/{id}/status` | move an order to its next status |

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
| GET | `/ingredients` | list ingredients |
| POST | `/ingredients` | add an ingredient |
| PUT | `/ingredients/{id}` | edit an ingredient |
| GET | `/purchases` | recent purchases |
| POST | `/purchases` | record a purchase (adds stock and updates the average cost) |
| GET | `/waste` | recent waste entries |
| POST | `/waste` | log waste (takes stock off) |

## Staff

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/employees` | list staff with hours this week |
| POST | `/employees` | add an employee |
| PUT | `/employees/{id}` | edit an employee |
| POST | `/employees/{id}/clock-in` | start a shift |
| POST | `/employees/{id}/clock-out` | end a shift |

## Dashboard

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/stats` | today's revenue, profit, sales by hour, best sellers and waiter totals |

## Errors

When something is refused, the response has a `detail` field with a message you can show to staff, for example `Not enough Milk in stock for this order`.
