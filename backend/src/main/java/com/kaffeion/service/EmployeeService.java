package com.kaffeion.service;

import com.kaffeion.domain.*;
import com.kaffeion.repo.*;
import com.kaffeion.web.Dtos.*;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EmployeeService {
    private final EmployeeRepository employees;
    private final AttendanceRepository attendance;

    public EmployeeService(EmployeeRepository e, AttendanceRepository a) {
        this.employees = e;
        this.attendance = a;
    }

    @Transactional(readOnly = true)
    public List<EmployeeView> list() {
        Map<Long, Double> hours = weekHours();
        return employees.findAll().stream().sorted(Comparator.comparing(e -> e.id))
                .map(e -> view(e, hours.getOrDefault(e.id, 0.0))).toList();
    }

    @Transactional(readOnly = true)
    public StaffSummary summary() {
        List<EmployeeView> all = list();
        long onShift = all.stream().filter(e -> e.active() && e.onShift()).count();
        double hours = Math.round(all.stream().mapToDouble(EmployeeView::hoursThisWeek).sum() * 10.0) / 10.0;
        java.math.BigDecimal pay = all.stream().map(EmployeeView::weekPay)
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
        return new StaffSummary(onShift, hours, pay.setScale(0, java.math.RoundingMode.HALF_UP));
    }

    @Transactional
    public EmployeeView save(Long id, EmployeeReq r) {
        Employee e = id == null ? new Employee() : find(id);
        e.name = r.name().trim();
        e.role = r.role();
        e.phone = r.phone();
        e.hourlyRate = r.hourlyRate() == null ? java.math.BigDecimal.ZERO : r.hourlyRate();
        e.active = r.active();
        employees.save(e);
        return view(e, weekHours().getOrDefault(e.id, 0.0));
    }

    @Transactional
    public EmployeeView clockIn(Long id) {
        Employee e = find(id);
        if (!e.active) throw new ResponseStatusException(HttpStatus.CONFLICT, e.name + " is not active");
        if (e.clockedInAt != null) throw new ResponseStatusException(HttpStatus.CONFLICT, e.name + " is already clocked in");
        Attendance a = new Attendance();
        a.employee = e;
        a.clockIn = Instant.now();
        attendance.save(a);
        e.clockedInAt = a.clockIn;
        return view(e, weekHours().getOrDefault(e.id, 0.0));
    }

    @Transactional
    public EmployeeView clockOut(Long id) {
        Employee e = find(id);
        Attendance a = attendance.findFirstByEmployeeIdAndClockOutIsNullOrderByClockInDesc(id).orElse(null);
        if (a != null) a.clockOut = Instant.now();
        e.clockedInAt = null;
        attendance.flush();
        return view(e, weekHours().getOrDefault(e.id, 0.0));
    }

    private Map<Long, Double> weekHours() {
        Instant now = Instant.now();
        Instant weekStart = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                .atStartOfDay(ZoneId.systemDefault()).toInstant();
        Map<Long, Double> hours = new HashMap<>();
        for (Attendance a : attendance.findByClockInAfter(weekStart)) {
            Instant end = a.clockOut != null ? a.clockOut : now;
            double h = Duration.between(a.clockIn, end).toSeconds() / 3600.0;
            hours.merge(a.employee.id, h, Double::sum);
        }
        hours.replaceAll((k, v) -> Math.round(v * 10.0) / 10.0);
        return hours;
    }

    private Employee find(Long id) {
        return employees.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
    }

    private static EmployeeView view(Employee e, double hours) {
        return new EmployeeView(e.id, e.name, e.role, e.phone, e.hourlyRate, e.active,
                e.clockedInAt != null, e.clockedInAt, hours,
                java.math.BigDecimal.valueOf(hours).multiply(e.hourlyRate));
    }
}
