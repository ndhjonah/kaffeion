package com.kaffeion.web;

import com.kaffeion.service.DashboardService;
import com.kaffeion.web.Dtos.Stats;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/stats")
public class DashboardController {
    private final DashboardService service;

    public DashboardController(DashboardService service) { this.service = service; }

    @GetMapping
    public Stats stats() { return service.stats(); }
}
