package com.kaffeion.web;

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
    public List<OrderView> list() { return service.recent(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderView create(@Valid @RequestBody CreateOrderReq req) { return service.create(req); }

    @PatchMapping("/{id}/status")
    public OrderView setStatus(@PathVariable("id") Long id, @Valid @RequestBody OrderStatusReq req) {
        return service.setStatus(id, req.status());
    }
}
