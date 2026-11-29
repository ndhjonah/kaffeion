package com.kaffeion.web;

import com.kaffeion.domain.Ingredient;
import com.kaffeion.service.InventoryService;
import com.kaffeion.web.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class InventoryController {
    private final InventoryService service;

    public InventoryController(InventoryService service) { this.service = service; }

    @GetMapping("/ingredients")
    public List<Ingredient> ingredients() { return service.list(); }

    @PostMapping("/ingredients")
    @ResponseStatus(HttpStatus.CREATED)
    public Ingredient create(@Valid @RequestBody IngredientReq req) { return service.save(null, req); }

    @PutMapping("/ingredients/{id}")
    public Ingredient update(@PathVariable("id") Long id, @Valid @RequestBody IngredientReq req) {
        return service.save(id, req);
    }

    @GetMapping("/purchases")
    public List<PurchaseView> purchases() { return service.recentPurchases(); }

    @PostMapping("/purchases")
    @ResponseStatus(HttpStatus.CREATED)
    public PurchaseView buy(@Valid @RequestBody PurchaseReq req) { return service.buy(req); }

    @GetMapping("/waste")
    public List<WasteView> waste() { return service.recentWaste(); }

    @PostMapping("/waste")
    @ResponseStatus(HttpStatus.CREATED)
    public WasteView logWaste(@Valid @RequestBody WasteReq req) { return service.logWaste(req); }
}
