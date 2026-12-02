package com.kaffeion.repo;

import com.kaffeion.domain.Order;
import com.kaffeion.domain.OrderStatus;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCreatedAtAfter(Instant since);
    List<Order> findTop5ByOrderByCreatedAtDesc();
    List<Order> findByStatusInOrderByCreatedAtDesc(Collection<OrderStatus> statuses);
    Page<Order> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<Order> findByStatusOrderByCreatedAtDesc(OrderStatus status, Pageable pageable);
    long countByStatus(OrderStatus status);
    long countByStatusIn(Collection<OrderStatus> statuses);
    boolean existsByTableIdAndStatusIn(Long tableId, Collection<OrderStatus> statuses);
}
