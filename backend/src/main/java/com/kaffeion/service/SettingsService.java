package com.kaffeion.service;

import com.kaffeion.domain.RestaurantSettings;
import com.kaffeion.repo.SettingsRepository;
import com.kaffeion.web.Dtos.SettingsView;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SettingsService {
    private final SettingsRepository repo;

    public SettingsService(SettingsRepository repo) { this.repo = repo; }

    @Transactional
    public SettingsView get() { return view(load()); }

    @Transactional
    public SettingsView update(SettingsView in) {
        RestaurantSettings s = load();
        s.name = text(in.name(), "Kaffeion");
        s.tagline = text(in.tagline(), "Restaurant Manager");
        s.owner = text(in.owner(), "Admin");
        s.banner = in.banner() == null ? "" : in.banner().trim();
        s.noticeTitle = text(in.noticeTitle(), "Today’s special");
        s.noticeText = text(in.noticeText(), s.noticeText);
        return view(repo.save(s));
    }

    private RestaurantSettings load() {
        return repo.findById(1L).orElseGet(() -> repo.save(new RestaurantSettings()));
    }

    private static String text(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value.trim();
    }

    private static SettingsView view(RestaurantSettings s) {
        return new SettingsView(s.name, s.tagline, s.owner, s.banner, s.noticeTitle, s.noticeText);
    }
}
