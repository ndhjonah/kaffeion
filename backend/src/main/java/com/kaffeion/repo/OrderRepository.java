package com.kaffeion.repo;

import com.kaffeion.domain.Order;
import com.kaffeion.domain.OrderStatus;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findTop100ByOrderByCreatedAtDesc();
    List<Order> findByCreatedAtAfter(Instant since);
    boolean existsByTableIdAndStatusIn(Long tableId, Collection<OrderStatus> statuses);
}
