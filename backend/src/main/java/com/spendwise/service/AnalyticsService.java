package com.spendwise.service;

import com.spendwise.dto.AnalyticsDtos.*;
import com.spendwise.dto.ExpenseDtos.ExpenseDto;
import com.spendwise.entity.Category;
import com.spendwise.entity.Expense;
import com.spendwise.repository.CategoryRepository;
import com.spendwise.repository.ExpenseRepository;
import com.spendwise.util.MoneyUtil;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class AnalyticsService {

    private static final String[] MONTH_SHORT_NAMES = {
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    };

    private static final String[] FALLBACK_COLORS = {
        "#4F46E5", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444",
        "#06B6D4", "#EC4899", "#3B82F6", "#14B8A6", "#F97316",
        "#6366F1", "#64748B"
    };

    private final ExpenseRepository expenseRepository;
    private final CategoryRepository categoryRepository;

    public AnalyticsService(ExpenseRepository expenseRepository, CategoryRepository categoryRepository) {
        this.expenseRepository = expenseRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(Long userId, LocalDate clientToday) {
        LocalDate today = clientToday != null ? clientToday : LocalDate.now();
        YearMonth ym = YearMonth.from(today);
        LocalDate monthStart = ym.atDay(1);
        LocalDate monthEnd = ym.atEndOfMonth();

        LocalDate weekStart = today.with(DayOfWeek.MONDAY);
        LocalDate weekEnd = weekStart.plusDays(6);

        LocalDate yearStart = LocalDate.of(today.getYear(), 1, 1);
        LocalDate yearEnd = LocalDate.of(today.getYear(), 12, 31);

        BigDecimal totalThisMonth = scale2(expenseRepository.sumAmountByUserAndDateRange(userId, monthStart, monthEnd));
        long monthTxCount = expenseRepository.countByUserAndDateRange(userId, monthStart, monthEnd);

        BigDecimal totalToday = scale2(expenseRepository.sumAmountByUserAndDateRange(userId, today, today));
        long todayTxCount = expenseRepository.countByUserAndDateRange(userId, today, today);

        BigDecimal totalThisWeek = scale2(expenseRepository.sumAmountByUserAndDateRange(userId, weekStart, weekEnd));
        long weekTxCount = expenseRepository.countByUserAndDateRange(userId, weekStart, weekEnd);

        long totalAllTimeCount = expenseRepository.countByUserId(userId);

        HighestExpenseDto highestMonth = expenseRepository
            .findTopByUserIdAndExpenseDateBetweenOrderByAmountDescExpenseDateDesc(userId, monthStart, monthEnd)
            .map(e -> new HighestExpenseDto(e.getId(), e.getTitle(), e.getAmount(), e.getCategory(), e.getExpenseDate()))
            .orElse(null);

        Map<Integer, Object[]> monthAggMap = toMonthMap(
            expenseRepository.aggregateMonthlyByUserAndDateRange(userId, yearStart, yearEnd)
        );
        List<MonthlyPointDto> monthlyOverview = new ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            Object[] row = monthAggMap.get(m);
            BigDecimal total = row != null ? scale2((BigDecimal) row[1]) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            long count = row != null ? ((Number) row[2]).longValue() : 0L;
            monthlyOverview.add(new MonthlyPointDto(m, MONTH_SHORT_NAMES[m - 1], total, BigDecimal.ZERO, count));
        }

        Map<LocalDate, Object[]> weekDayMap = toDateMap(
            expenseRepository.aggregateDailyByUserAndDateRange(userId, weekStart, weekEnd)
        );
        List<DailyStatDto> weeklyAnalysis = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            LocalDate d = weekStart.plusDays(i);
            Object[] row = weekDayMap.get(d);
            BigDecimal total = row != null ? scale2((BigDecimal) row[1]) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            long count = row != null ? ((Number) row[2]).longValue() : 0L;
            String label = d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            weeklyAnalysis.add(new DailyStatDto(d.getDayOfMonth(), d, label, total, count));
        }

        Map<LocalDate, Object[]> monthDayMap = toDateMap(
            expenseRepository.aggregateDailyByUserAndDateRange(userId, monthStart, monthEnd)
        );
        List<DailyStatDto> dailyTrends = new ArrayList<>();
        for (int day = 1; day <= ym.lengthOfMonth(); day++) {
            LocalDate d = ym.atDay(day);
            Object[] row = monthDayMap.get(d);
            BigDecimal total = row != null ? scale2((BigDecimal) row[1]) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            long count = row != null ? ((Number) row[2]).longValue() : 0L;
            String label = day + " " + MONTH_SHORT_NAMES[ym.getMonthValue() - 1];
            dailyTrends.add(new DailyStatDto(day, d, label, total, count));
        }

        Map<String, String> colorMap = getCategoryColorMap(userId);
        List<CategoryStatDto> categoryDistribution = buildCategoryStats(
            expenseRepository.aggregateCategoryByUserAndDateRange(userId, monthStart, monthEnd),
            colorMap,
            totalThisMonth
        );

        List<ExpenseDto> recentTransactions = expenseRepository
            .findTop8ByUserIdOrderByExpenseDateDescCreatedAtDesc(userId)
            .stream()
            .map(ExpenseDto::from)
            .toList();

        DashboardSummaryDto summary = new DashboardSummaryDto();
        summary.setTotalThisMonth(totalThisMonth);
        summary.setMonthTransactionCount(monthTxCount);
        summary.setTotalToday(totalToday);
        summary.setTodayTransactionCount(todayTxCount);
        summary.setTotalThisWeek(totalThisWeek);
        summary.setWeekTransactionCount(weekTxCount);
        summary.setTotalTransactions(totalAllTimeCount);
        summary.setHighestExpenseThisMonth(highestMonth);

        DashboardChartsDto charts = new DashboardChartsDto();
        charts.setMonthlyOverview(monthlyOverview);
        charts.setWeeklyAnalysis(weeklyAnalysis);
        charts.setCategoryDistribution(categoryDistribution);
        charts.setDailyTrends(dailyTrends);

        DashboardResponse resp = new DashboardResponse();
        resp.setToday(today);
        resp.setCurrentMonth(ym.getMonthValue());
        resp.setCurrentYear(ym.getYear());
        resp.setSummary(summary);
        resp.setCharts(charts);
        resp.setRecentTransactions(recentTransactions);
        return resp;
    }

    @Transactional(readOnly = true)
    public List<DaySummaryDto> getDailyAnalytics(
        Long userId,
        LocalDate startDate,
        LocalDate endDate,
        Integer month,
        Integer year,
        LocalDate clientToday
    ) {
        LocalDate start;
        LocalDate end;
        if (startDate != null && endDate != null) {
            start = startDate;
            end = endDate;
        } else if (month != null && year != null) {
            YearMonth ym = YearMonth.of(year, month);
            start = ym.atDay(1);
            end = ym.atEndOfMonth();
        } else {
            end = clientToday != null ? clientToday : LocalDate.now();
            start = end.minusDays(29);
        }

        return expenseRepository.aggregateDailyByUserAndDateRange(userId, start, end).stream()
            .map(row -> new DaySummaryDto(
                (LocalDate) row[0],
                scale2((BigDecimal) row[1]),
                ((Number) row[2]).longValue()
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public WeeklyReportResponse getWeeklyAnalytics(Long userId, LocalDate clientToday) {
        LocalDate today = clientToday != null ? clientToday : LocalDate.now();
        LocalDate weekStart = today.with(DayOfWeek.MONDAY);
        LocalDate weekEnd = weekStart.plusDays(6);

        Map<LocalDate, Object[]> map = toDateMap(
            expenseRepository.aggregateDailyByUserAndDateRange(userId, weekStart, weekEnd)
        );

        List<DailyStatDto> days = new ArrayList<>();
        BigDecimal totalSpent = BigDecimal.ZERO;
        long totalCount = 0;

        for (int i = 0; i < 7; i++) {
            LocalDate d = weekStart.plusDays(i);
            Object[] row = map.get(d);
            BigDecimal dayTotal = row != null ? scale2((BigDecimal) row[1]) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            long count = row != null ? ((Number) row[2]).longValue() : 0L;
            totalSpent = totalSpent.add(dayTotal);
            totalCount += count;
            days.add(new DailyStatDto(
                d.getDayOfMonth(),
                d,
                d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                dayTotal,
                count
            ));
        }

        return new WeeklyReportResponse(weekStart, weekEnd, scale2(totalSpent), totalCount, days);
    }

    @Transactional(readOnly = true)
    public MonthlyReportResponse getMonthlyReport(Long userId, int month, int year) {
        YearMonth ym = YearMonth.of(year, month);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();
        int daysInMonth = ym.lengthOfMonth();

        List<Expense> expenses = expenseRepository
            .findByUserIdAndExpenseDateBetweenOrderByExpenseDateDescCreatedAtDesc(userId, start, end);

        Map<LocalDate, List<ExpenseDto>> groupedByDate = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal> dayTotals = new HashMap<>();
        BigDecimal totalSpending = BigDecimal.ZERO;

        for (Expense e : expenses) {
            totalSpending = totalSpending.add(e.getAmount());
            dayTotals.merge(e.getExpenseDate(), e.getAmount(), BigDecimal::add);
            groupedByDate.computeIfAbsent(e.getExpenseDate(), k -> new ArrayList<>())
                .add(ExpenseDto.from(e));
        }
        totalSpending = scale2(totalSpending);

        BigDecimal avgDaily = totalSpending.divide(BigDecimal.valueOf(daysInMonth), 2, RoundingMode.HALF_UP);
        int activeDays = dayTotals.size();
        BigDecimal avgActive = activeDays > 0
            ? totalSpending.divide(BigDecimal.valueOf(activeDays), 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        List<DailyStatDto> dailyBreakdown = new ArrayList<>();
        DaySummaryDto highestDay = null;
        DaySummaryDto lowestDay = null;

        for (int day = 1; day <= daysInMonth; day++) {
            LocalDate d = ym.atDay(day);
            List<ExpenseDto> items = groupedByDate.getOrDefault(d, List.of());
            BigDecimal dayTotal = scale2(dayTotals.getOrDefault(d, BigDecimal.ZERO));
            long count = items.size();

            dailyBreakdown.add(new DailyStatDto(
                day,
                d,
                day + " " + MONTH_SHORT_NAMES[month - 1],
                dayTotal,
                count
            ));

            if (count > 0) {
                if (highestDay == null || dayTotal.compareTo(highestDay.getTotal()) > 0) {
                    highestDay = new DaySummaryDto(d, dayTotal, count);
                }
                if (lowestDay == null || dayTotal.compareTo(lowestDay.getTotal()) < 0) {
                    lowestDay = new DaySummaryDto(d, dayTotal, count);
                }
            }
        }

        Map<String, String> colorMap = getCategoryColorMap(userId);
        List<CategoryStatDto> categoryBreakdown = buildCategoryStats(
            expenseRepository.aggregateCategoryByUserAndDateRange(userId, start, end),
            colorMap,
            totalSpending
        );

        CategoryStatDto mostUsedCategory = categoryBreakdown.stream()
            .max(Comparator.comparingLong(CategoryStatDto::getCount).thenComparing(CategoryStatDto::getTotal))
            .orElse(null);

        List<DateGroupDto> dateGroups = groupedByDate.entrySet().stream()
            .map(entry -> new DateGroupDto(
                entry.getKey(),
                scale2(dayTotals.get(entry.getKey())),
                entry.getValue().size(),
                entry.getValue()
            ))
            .toList();

        MonthlyReportResponse resp = new MonthlyReportResponse();
        resp.setMonth(month);
        resp.setYear(year);
        resp.setDaysInMonth(daysInMonth);
        resp.setTotalSpending(totalSpending);
        resp.setTransactionCount(expenses.size());
        resp.setAverageDailySpending(avgDaily);
        resp.setAverageActiveDaySpending(avgActive);
        resp.setActiveDaysCount(activeDays);
        resp.setHighestSpendingDay(highestDay);
        resp.setLowestSpendingDay(lowestDay);
        resp.setMostUsedCategory(mostUsedCategory);
        resp.setCategoryBreakdown(categoryBreakdown);
        resp.setDailyBreakdown(dailyBreakdown);
        resp.setDateGroups(dateGroups);
        return resp;
    }

    @Transactional(readOnly = true)
    public YearlyReportResponse getYearlyReport(Long userId, int year) {
        LocalDate start = LocalDate.of(year, 1, 1);
        LocalDate end = LocalDate.of(year, 12, 31);
        LocalDate prevStart = LocalDate.of(year - 1, 1, 1);
        LocalDate prevEnd = LocalDate.of(year - 1, 12, 31);

        Map<Integer, Object[]> currMap = toMonthMap(
            expenseRepository.aggregateMonthlyByUserAndDateRange(userId, start, end)
        );
        Map<Integer, Object[]> prevMap = toMonthMap(
            expenseRepository.aggregateMonthlyByUserAndDateRange(userId, prevStart, prevEnd)
        );

        BigDecimal totalSpending = BigDecimal.ZERO;
        BigDecimal prevYearTotal = BigDecimal.ZERO;
        long totalCount = 0;
        int activeMonths = 0;
        MonthSummaryDto highestMonth = null;
        MonthSummaryDto lowestMonth = null;

        List<MonthlyPointDto> monthlyBreakdown = new ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            Object[] curr = currMap.get(m);
            Object[] prev = prevMap.get(m);
            BigDecimal mTotal = curr != null ? scale2((BigDecimal) curr[1]) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            BigDecimal pTotal = prev != null ? scale2((BigDecimal) prev[1]) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            long count = curr != null ? ((Number) curr[2]).longValue() : 0L;

            totalSpending = totalSpending.add(mTotal);
            prevYearTotal = prevYearTotal.add(pTotal);
            totalCount += count;

            String label = MONTH_SHORT_NAMES[m - 1];
            if (count > 0) {
                activeMonths++;
                if (highestMonth == null || mTotal.compareTo(highestMonth.getTotal()) > 0) {
                    highestMonth = new MonthSummaryDto(m, label, mTotal, count);
                }
                if (lowestMonth == null || mTotal.compareTo(lowestMonth.getTotal()) < 0) {
                    lowestMonth = new MonthSummaryDto(m, label, mTotal, count);
                }
            }

            monthlyBreakdown.add(new MonthlyPointDto(m, label, mTotal, pTotal, count));
        }

        totalSpending = scale2(totalSpending);
        prevYearTotal = scale2(prevYearTotal);
        BigDecimal avgMonthly = activeMonths > 0
            ? totalSpending.divide(BigDecimal.valueOf(activeMonths), 2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        Map<String, String> colorMap = getCategoryColorMap(userId);
        List<CategoryStatDto> categoryAnalysis = buildCategoryStats(
            expenseRepository.aggregateCategoryByUserAndDateRange(userId, start, end),
            colorMap,
            totalSpending
        );

        YearlyReportResponse resp = new YearlyReportResponse();
        resp.setYear(year);
        resp.setTotalSpending(totalSpending);
        resp.setPrevYearTotalSpending(prevYearTotal);
        resp.setTransactionCount(totalCount);
        resp.setAverageMonthlySpending(avgMonthly);
        resp.setActiveMonths(activeMonths);
        resp.setHighestSpendingMonth(highestMonth);
        resp.setLowestSpendingMonth(lowestMonth);
        resp.setMonthlyBreakdown(monthlyBreakdown);
        resp.setCategoryAnalysis(categoryAnalysis);
        return resp;
    }

    @Transactional(readOnly = true)
    public CategoryAnalyticsResponse getCategoryAnalytics(
        Long userId,
        LocalDate startDate,
        LocalDate endDate,
        Integer month,
        Integer year
    ) {
        List<Object[]> rows;
        if (startDate != null && endDate != null) {
            rows = expenseRepository.aggregateCategoryByUserAndDateRange(userId, startDate, endDate);
        } else if (month != null && year != null) {
            YearMonth ym = YearMonth.of(year, month);
            rows = expenseRepository.aggregateCategoryByUserAndDateRange(userId, ym.atDay(1), ym.atEndOfMonth());
        } else if (year != null) {
            rows = expenseRepository.aggregateCategoryByUserAndDateRange(
                userId, LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31)
            );
        } else {
            rows = expenseRepository.aggregateCategoryAllTimeByUser(userId);
        }

        BigDecimal totalSpending = rows.stream()
            .map(r -> (BigDecimal) r[1])
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        totalSpending = scale2(totalSpending);

        Map<String, String> colorMap = getCategoryColorMap(userId);
        List<CategoryStatDto> categories = buildCategoryStats(rows, colorMap, totalSpending);
        return new CategoryAnalyticsResponse(totalSpending, categories);
    }

    private Map<String, String> getCategoryColorMap(Long userId) {
        Map<String, String> map = new HashMap<>();
        for (Category c : categoryRepository.findByUserIdOrderByIsDefaultDescNameAsc(userId)) {
            map.put(c.getName(), c.getColor());
        }
        return map;
    }

    private List<CategoryStatDto> buildCategoryStats(
        List<Object[]> rows,
        Map<String, String> colorMap,
        BigDecimal totalSpending
    ) {
        List<CategoryStatDto> list = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            Object[] row = rows.get(i);
            String name = (String) row[0];
            BigDecimal catTotal = scale2((BigDecimal) row[1]);
            long count = ((Number) row[2]).longValue();
            double pct = MoneyUtil.percentage(catTotal, totalSpending);
            String color = colorMap.getOrDefault(name, FALLBACK_COLORS[i % FALLBACK_COLORS.length]);
            list.add(new CategoryStatDto(name, catTotal, count, pct, color));
        }
        return list;
    }

    private Map<Integer, Object[]> toMonthMap(List<Object[]> rows) {
        Map<Integer, Object[]> map = new HashMap<>();
        for (Object[] row : rows) {
            map.put(((Number) row[0]).intValue(), row);
        }
        return map;
    }

    private Map<LocalDate, Object[]> toDateMap(List<Object[]> rows) {
        Map<LocalDate, Object[]> map = new HashMap<>();
        for (Object[] row : rows) {
            map.put((LocalDate) row[0], row);
        }
        return map;
    }

    private BigDecimal scale2(BigDecimal val) {
        return MoneyUtil.scale2(val);
    }
}
