package com.spendwise.controller;

import com.spendwise.dto.AnalyticsDtos.*;
import com.spendwise.dto.ApiResponse;
import com.spendwise.exception.ApiException;
import com.spendwise.security.UserPrincipal;
import com.spendwise.service.AnalyticsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/dashboard")
    public ApiResponse<DashboardResponse> dashboard(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ApiResponse.ok(
            "Dashboard analytics fetched",
            analyticsService.getDashboard(principal.getId(), today)
        );
    }

    @GetMapping("/daily")
    public ApiResponse<Map<String, Object>> daily(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) Integer year,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        List<DaySummaryDto> days = analyticsService.getDailyAnalytics(
            principal.getId(), startDate, endDate, month, year, today
        );
        return ApiResponse.ok("Daily analytics fetched", Map.of("days", days));
    }

    @GetMapping("/weekly")
    public ApiResponse<WeeklyReportResponse> weekly(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        return ApiResponse.ok(
            "Weekly analytics fetched",
            analyticsService.getWeeklyAnalytics(principal.getId(), today)
        );
    }

    @GetMapping("/monthly")
    public ApiResponse<MonthlyReportResponse> monthly(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) Integer year
    ) {
        LocalDate now = LocalDate.now();
        int m = month != null ? month : now.getMonthValue();
        int y = year != null ? year : now.getYear();
        if (m < 1 || m > 12 || y < 2000 || y > 2100) {
            throw new ApiException("Please provide valid month (1-12) and year", HttpStatus.BAD_REQUEST);
        }
        return ApiResponse.ok(
            "Monthly report fetched",
            analyticsService.getMonthlyReport(principal.getId(), m, y)
        );
    }

    @GetMapping("/yearly")
    public ApiResponse<YearlyReportResponse> yearly(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) Integer year
    ) {
        int y = year != null ? year : LocalDate.now().getYear();
        if (y < 2000 || y > 2100) {
            throw new ApiException("Please provide a valid year", HttpStatus.BAD_REQUEST);
        }
        return ApiResponse.ok(
            "Yearly report fetched",
            analyticsService.getYearlyReport(principal.getId(), y)
        );
    }

    @GetMapping("/category")
    public ApiResponse<CategoryAnalyticsResponse> category(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) Integer year
    ) {
        return ApiResponse.ok(
            "Category analytics fetched",
            analyticsService.getCategoryAnalytics(principal.getId(), startDate, endDate, month, year)
        );
    }
}
