package com.kaffeion.repo;

import com.kaffeion.domain.Purchase;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PurchaseRepository extends JpaRepository<Purchase, Long> {
    List<Purchase> findTop50ByOrderByCreatedAtDesc();
    List<Purchase> findByCreatedAtAfter(Instant since);
}
