package com.kaffeion.web;

import com.kaffeion.domain.Category;
import com.kaffeion.repo.CategoryRepository;
import com.kaffeion.service.MenuService;
import com.kaffeion.web.Dtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class MenuController {
    private final MenuService service;
    private final CategoryRepository categories;

    public MenuController(MenuService service, CategoryRepository categories) {
        this.service = service;
        this.categories = categories;
    }

    @GetMapping("/categories")
    public List<Category> categories() { return categories.findAll(); }

    @GetMapping("/menu")
    public List<MenuView> menu() { return service.list(); }

    @PostMapping("/menu")
    @ResponseStatus(HttpStatus.CREATED)
    public MenuView create(@Valid @RequestBody MenuItemReq req) { return service.create(req); }

    @PutMapping("/menu/{id}")
    public MenuView update(@PathVariable("id") Long id, @Valid @RequestBody MenuItemReq req) {
        return service.update(id, req);
    }

    @PutMapping("/menu/{id}/recipe")
    public MenuView recipe(@PathVariable("id") Long id, @Valid @RequestBody List<@Valid RecipeLineReq> lines) {
        return service.setRecipe(id, lines);
    }

    @DeleteMapping("/menu/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") Long id) { service.delete(id); }
}
