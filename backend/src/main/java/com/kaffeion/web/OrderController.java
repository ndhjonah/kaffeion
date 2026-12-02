package com.kaffeion.web;

import com.kaffeion.domain.OrderStatus;
import com.kaffeion.service.OrderService;
import com.kaffeion.web.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService service;

    public OrderController(OrderService service) { this.service = service; }

    @GetMapping
    public OrderPage list(@RequestParam(name = "status", required = false) OrderStatus status,
                          @RequestParam(name = "page", defaultValue = "0") int page,
                          @RequestParam(name = "size", defaultValue = "15") int size) {
        return service.page(status, page, size);
    }

    @GetMapping("/active")
    public List<OrderView> active() { return service.active(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderView create(@Valid @RequestBody CreateOrderReq req) { return service.create(req); }

    @PatchMapping("/{id}/status")
    public OrderView setStatus(@PathVariable("id") Long id, @Valid @RequestBody OrderStatusReq req) {
        return service.setStatus(id, req.status());
    }
}
