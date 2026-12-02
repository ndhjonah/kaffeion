package com.kaffeion.web;

import com.kaffeion.service.EmployeeService;
import com.kaffeion.web.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    private final EmployeeService service;

    public EmployeeController(EmployeeService service) { this.service = service; }

    @GetMapping
    public List<EmployeeView> list() { return service.list(); }

    @GetMapping("/summary")
    public StaffSummary summary() { return service.summary(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EmployeeView create(@Valid @RequestBody EmployeeReq req) { return service.save(null, req); }

    @PutMapping("/{id}")
    public EmployeeView update(@PathVariable("id") Long id, @Valid @RequestBody EmployeeReq req) {
        return service.save(id, req);
    }

    @PostMapping("/{id}/clock-in")
    public EmployeeView clockIn(@PathVariable("id") Long id) { return service.clockIn(id); }

    @PostMapping("/{id}/clock-out")
    public EmployeeView clockOut(@PathVariable("id") Long id) { return service.clockOut(id); }
}
