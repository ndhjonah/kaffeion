package com.kaffeion.web;

import com.kaffeion.service.AlertService;
import com.kaffeion.web.Dtos.AlertsView;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {
    private final AlertService service;

    public AlertController(AlertService service) { this.service = service; }

    @GetMapping
    public AlertsView alerts() { return service.alerts(); }
}
