package com.kaffeion.repo;

import com.kaffeion.domain.Attendance;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByClockInAfter(Instant since);
    Optional<Attendance> findFirstByEmployeeIdAndClockOutIsNullOrderByClockInDesc(Long employeeId);
}
