# Kaffeion

Kaffeion is a management system for a small restaurant or café. The waiter takes an order on one screen, the kitchen sees it on another, and the manager can see what sold, what it cost to make, and what is running low in the store room.

It has two parts: a REST API written with Spring Boot and PostgreSQL, and a single-page web app written with Angular. They live side by side in this repository, in `backend/` and `frontend/`.

## What you can do with it

**Take orders.** Pick a table (or takeaway), choose who is serving, and add dishes. Dishes can have a photo, which you add as a link on the menu page.

**Run the kitchen.** Orders move through Pending, Preparing, Ready, Served and Paid. A ticket turns orange and then red the longer it waits. Some things never need cooking, like a slice of cake or a bottled drink, so each menu item is marked either "cooked to order" or "ready-made". An order with only ready-made items skips the kitchen and shows up as ready to serve straight away.

**Keep track of stock.** Every dish has a recipe: which ingredients, and how much of each. When an order is placed, those amounts come off the shelf. If an ingredient runs short, the dishes that need it show as sold out. If an order is cancelled before cooking starts, the ingredients go back.

**Buy and write off ingredients.** Recording a purchase adds to the stock and works out a new average cost. Spoiled or dropped stock goes in the waste log. Anything below its reorder level appears on a shopping list with a suggested amount to buy.

**See what dishes really cost.** Because recipes know their ingredients, each dish shows its cost and margin. The dashboard shows revenue and profit after ingredients for the day.

**Manage staff.** Add employees with a role and hourly pay, clock them in and out, and see hours and labour cost for the week. Each order can record which waiter served it, and the reports show sales per waiter.

**Look at the numbers.** The dashboard and the reports page show sales by hour, best sellers, sales by category and earnings per dish. The bell in the top bar lists food waiting to be served and ingredients that are running low.

## Built with

- Java 25 and Spring Boot 4.1 (Spring Web MVC, Spring Data JPA, Bean Validation)
- PostgreSQL
- Angular 22, using standalone components and signals
- Plain SVG for the charts, so there is no chart library
- Maven for the backend, npm for the frontend

## Running it on your machine

You need Java 25 or newer, Maven, Node 24 with the Angular CLI, and PostgreSQL.

**1. Create the database**

```bash
sudo -u postgres psql -c "CREATE DATABASE kaffeion;"
```

**2. Set up the backend settings**

The real settings file is not committed, so copy the example and edit it if your database login is different from the default:

```bash
cd backend/src/main/resources
cp application.properties.example application.properties
```

The file reads these environment variables and falls back to the values on the right:

| Variable | Default |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/kaffeion` |
| `DB_USER` | `postgres` |
| `DB_PASSWORD` | `change-me` (set your own) |
| `CORS_ORIGIN` | `http://localhost:4200` |

**3. Start the backend**

```bash
cd backend
mvn spring-boot:run
```

It runs on http://localhost:8080. The first time it starts against an empty database it fills in a sample menu, ingredients with recipes, eight tables and a few staff members, so there is something to look at straight away.

**4. Start the frontend**

In a second terminal:

```bash
cd frontend
npm install
ng serve
```

Open http://localhost:4200.

If the page says it cannot reach the server, the backend is not running on port 8080, or `CORS_ORIGIN` does not match the address you opened the frontend on.

## How the project is laid out

```
backend/
  src/main/java/com/kaffeion/
    domain/     JPA entities and enums
    repo/       Spring Data repositories
    service/    the business rules (orders, stock, staff, dashboard)
    web/        controllers and the request/response records
frontend/
  src/app/
    pages/      one file per screen
    store.ts    the shared data store
    ...         shell, charts, icons, helpers
  src/styles/   styles split by area, pulled in by styles.scss
docs/           database tables and API endpoints
```
