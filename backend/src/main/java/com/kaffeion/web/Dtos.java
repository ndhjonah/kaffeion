package com.kaffeion.web;

import com.kaffeion.domain.Category;
import com.kaffeion.domain.EmployeeRole;
import com.kaffeion.domain.OrderStatus;
import com.kaffeion.domain.OrderType;
import com.kaffeion.domain.TableStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class Dtos {
    private Dtos() {}

    // menu and recipes
    public record MenuItemReq(@NotBlank String name, String description, String imageUrl,
                              @NotNull @Positive BigDecimal price,
                              @NotNull Long categoryId, boolean available, boolean needsCooking) {}
    public record RecipeLineReq(@NotNull Long ingredientId, @NotNull @Positive BigDecimal quantity) {}
    public record RecipeLineView(Long ingredientId, String ingredientName, String unit, BigDecimal quantity) {}
    public record MenuView(Long id, String name, String description, String imageUrl, BigDecimal price, Category category,
                           boolean available, boolean needsCooking, List<RecipeLineView> recipe,
                           BigDecimal cost, Integer canMake, boolean soldOut) {}

    // tables
    public record TableReq(@NotBlank String name, @Min(1) int seats) {}
    public record TableStatusReq(@NotNull TableStatus status) {}

    // orders
    public record OrderItemReq(@NotNull Long menuItemId, @Min(1) int quantity) {}
    public record CreateOrderReq(OrderType type, Long tableId, Long waiterId,
                                 @NotEmpty List<@Valid OrderItemReq> items) {}
    public record OrderStatusReq(@NotNull OrderStatus status) {}
    public record OrderItemView(Long id, String name, BigDecimal unitPrice, int quantity, boolean needsCooking) {}
    public record OrderView(Long id, Long tableId, String tableName, Long waiterId, String waiterName,
                            OrderType type, OrderStatus status, Instant createdAt, BigDecimal total,
                            List<OrderItemView> items) {}

    // inventory
    public record IngredientReq(@NotBlank String name, @NotBlank String unit,
                                @NotNull @PositiveOrZero BigDecimal stock,
                                @NotNull @PositiveOrZero BigDecimal reorderLevel,
                                @NotNull @PositiveOrZero BigDecimal costPerUnit) {}
    public record PurchaseReq(@NotNull Long ingredientId, @NotNull @Positive BigDecimal quantity,
                              @NotNull @PositiveOrZero BigDecimal totalCost, String supplier) {}
    public record PurchaseView(Long id, Long ingredientId, String ingredientName, String unit,
                               BigDecimal quantity, BigDecimal totalCost, String supplier, Instant createdAt) {}
    public record WasteReq(@NotNull Long ingredientId, @NotNull @Positive BigDecimal quantity, String reason) {}
    public record WasteView(Long id, Long ingredientId, String ingredientName, String unit,
                            BigDecimal quantity, String reason, Instant createdAt) {}

    // staff
    public record EmployeeReq(@NotBlank String name, @NotNull EmployeeRole role, String phone,
                              @PositiveOrZero BigDecimal hourlyRate, boolean active) {}
    public record EmployeeView(Long id, String name, EmployeeRole role, String phone, BigDecimal hourlyRate,
                               boolean active, boolean onShift, Instant clockedInAt, double hoursThisWeek) {}

    // dashboard
    public record TopItem(String name, long quantity) {}
    public record HourSales(int hour, BigDecimal amount) {}
    public record WaiterSales(String name, long orders, BigDecimal amount) {}
    public record Stats(BigDecimal revenueToday, BigDecimal profitToday, long ordersToday, long openOrders,
                        long occupiedTables, long totalTables, long lowStock, long staffOnShift,
                        List<TopItem> topItems, List<HourSales> salesByHour, List<WaiterSales> topWaiters) {}
}
