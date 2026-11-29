package com.kaffeion.repo;

import com.kaffeion.domain.WasteLog;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WasteRepository extends JpaRepository<WasteLog, Long> {
    List<WasteLog> findTop50ByOrderByCreatedAtDesc();
}
