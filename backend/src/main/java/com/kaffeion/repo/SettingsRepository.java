package com.kaffeion.repo;

import com.kaffeion.domain.RestaurantSettings;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SettingsRepository extends JpaRepository<RestaurantSettings, Long> {}
