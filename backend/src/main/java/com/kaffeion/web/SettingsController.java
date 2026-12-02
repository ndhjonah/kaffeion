package com.kaffeion.web;

import com.kaffeion.service.SettingsService;
import com.kaffeion.web.Dtos.SettingsView;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {
    private final SettingsService service;

    public SettingsController(SettingsService service) { this.service = service; }

    @GetMapping
    public SettingsView get() { return service.get(); }

    @PutMapping
    public SettingsView update(@Valid @RequestBody SettingsView body) { return service.update(body); }
}
