package com.kaffeion.web;

import com.kaffeion.domain.DiningTable;
import com.kaffeion.repo.DiningTableRepository;
import com.kaffeion.web.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/tables")
public class TableController {
    private final DiningTableRepository tables;

    public TableController(DiningTableRepository tables) { this.tables = tables; }

    @GetMapping
    public List<DiningTable> list() {
        return tables.findAll().stream().sorted((a, b) -> a.id.compareTo(b.id)).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DiningTable create(@Valid @RequestBody TableReq req) {
        DiningTable t = new DiningTable();
        t.name = req.name();
        t.seats = req.seats();
        return tables.save(t);
    }

    @PatchMapping("/{id}/status")
    public DiningTable setStatus(@PathVariable("id") Long id, @Valid @RequestBody TableStatusReq req) {
        DiningTable t = tables.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Table not found"));
        t.status = req.status();
        return tables.save(t);
    }
}
