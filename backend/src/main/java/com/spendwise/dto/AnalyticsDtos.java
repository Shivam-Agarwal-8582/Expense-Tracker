package com.spendwise.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class AnalyticsDtos {

    public static class CategoryStatDto {
        private String category;
        private BigDecimal total;
        private long count;
        private double percentage;
        private String color;

        public CategoryStatDto(String category, BigDecimal total, long count, double percentage, String color) {
            this.category = category;
            this.total = total;
            this.count = count;
            this.percentage = percentage;
            this.color = color;
        }

        public String getCategory() { return category; }
        public BigDecimal getTotal() { return total; }
        public long getCount() { return count; }
        public double getPercentage() { return percentage; }
        public String getColor() { return color; }
    }

    public static class DailyStatDto {
        private Integer day;
        private LocalDate date;
        private String label;
        private BigDecimal total;
        private long count;

        public DailyStatDto(Integer day, LocalDate date, String label, BigDecimal total, long count) {
            this.day = day;
            this.date = date;
            this.label = label;
            this.total = total;
            this.count = count;
        }

        public Integer getDay() { return day; }
        public LocalDate getDate() { return date; }
        public String getLabel() { return label; }
        public BigDecimal getTotal() { return total; }
        public long getCount() { return count; }
    }

    public static class MonthlyPointDto {
        private int month;
        private String label;
        private BigDecimal total;
        private BigDecimal prevYearTotal;
        private long count;

        public MonthlyPointDto(int month, String label, BigDecimal total, BigDecimal prevYearTotal, long count) {
            this.month = month;
            this.label = label;
            this.total = total;
            this.prevYearTotal = prevYearTotal;
            this.count = count;
        }

        public int getMonth() { return month; }
        public String getLabel() { return label; }
        public BigDecimal getTotal() { return total; }
        public BigDecimal getPrevYearTotal() { return prevYearTotal; }
        public long getCount() { return count; }
    }

    public static class DaySummaryDto {
        private LocalDate date;
        private BigDecimal total;
        private long count;

        public DaySummaryDto(LocalDate date, BigDecimal total, long count) {
            this.date = date;
            this.total = total;
            this.count = count;
        }

        public LocalDate getDate() { return date; }
        public BigDecimal getTotal() { return total; }
        public long getCount() { return count; }
    }

    public static class MonthSummaryDto {
        private int month;
        private String label;
        private BigDecimal total;
        private long count;

        public MonthSummaryDto(int month, String label, BigDecimal total, long count) {
            this.month = month;
            this.label = label;
            this.total = total;
            this.count = count;
        }

        public int getMonth() { return month; }
        public String getLabel() { return label; }
        public BigDecimal getTotal() { return total; }
        public long getCount() { return count; }
    }

    public static class DateGroupDto {
        private LocalDate date;
        private BigDecimal total;
        private int count;
        private List<ExpenseDtos.ExpenseDto> expenses;

        public DateGroupDto(LocalDate date, BigDecimal total, int count, List<ExpenseDtos.ExpenseDto> expenses) {
            this.date = date;
            this.total = total;
            this.count = count;
            this.expenses = expenses;
        }

        public LocalDate getDate() { return date; }
        public BigDecimal getTotal() { return total; }
        public int getCount() { return count; }
        public List<ExpenseDtos.ExpenseDto> getExpenses() { return expenses; }
    }

    public static class HighestExpenseDto {
        private Long id;
        private String title;
        private BigDecimal amount;
        private String category;
        private LocalDate date;

        public HighestExpenseDto(Long id, String title, BigDecimal amount, String category, LocalDate date) {
            this.id = id;
            this.title = title;
            this.amount = amount;
            this.category = category;
            this.date = date;
        }

        public Long getId() { return id; }
        public String getTitle() { return title; }
        public BigDecimal getAmount() { return amount; }
        public String getCategory() { return category; }
        public LocalDate getDate() { return date; }
    }

    public static class DashboardSummaryDto {
        private BigDecimal totalThisMonth;
        private long monthTransactionCount;
        private BigDecimal totalToday;
        private long todayTransactionCount;
        private BigDecimal totalThisWeek;
        private long weekTransactionCount;
        private long totalTransactions;
        private HighestExpenseDto highestExpenseThisMonth;

        public BigDecimal getTotalThisMonth() { return totalThisMonth; }
        public void setTotalThisMonth(BigDecimal totalThisMonth) { this.totalThisMonth = totalThisMonth; }
        public long getMonthTransactionCount() { return monthTransactionCount; }
        public void setMonthTransactionCount(long monthTransactionCount) { this.monthTransactionCount = monthTransactionCount; }
        public BigDecimal getTotalToday() { return totalToday; }
        public void setTotalToday(BigDecimal totalToday) { this.totalToday = totalToday; }
        public long getTodayTransactionCount() { return todayTransactionCount; }
        public void setTodayTransactionCount(long todayTransactionCount) { this.todayTransactionCount = todayTransactionCount; }
        public BigDecimal getTotalThisWeek() { return totalThisWeek; }
        public void setTotalThisWeek(BigDecimal totalThisWeek) { this.totalThisWeek = totalThisWeek; }
        public long getWeekTransactionCount() { return weekTransactionCount; }
        public void setWeekTransactionCount(long weekTransactionCount) { this.weekTransactionCount = weekTransactionCount; }
        public long getTotalTransactions() { return totalTransactions; }
        public void setTotalTransactions(long totalTransactions) { this.totalTransactions = totalTransactions; }
        public HighestExpenseDto getHighestExpenseThisMonth() { return highestExpenseThisMonth; }
        public void setHighestExpenseThisMonth(HighestExpenseDto highestExpenseThisMonth) { this.highestExpenseThisMonth = highestExpenseThisMonth; }
    }

    public static class DashboardChartsDto {
        private List<MonthlyPointDto> monthlyOverview;
        private List<DailyStatDto> weeklyAnalysis;
        private List<CategoryStatDto> categoryDistribution;
        private List<DailyStatDto> dailyTrends;

        public List<MonthlyPointDto> getMonthlyOverview() { return monthlyOverview; }
        public void setMonthlyOverview(List<MonthlyPointDto> monthlyOverview) { this.monthlyOverview = monthlyOverview; }
        public List<DailyStatDto> getWeeklyAnalysis() { return weeklyAnalysis; }
        public void setWeeklyAnalysis(List<DailyStatDto> weeklyAnalysis) { this.weeklyAnalysis = weeklyAnalysis; }
        public List<CategoryStatDto> getCategoryDistribution() { return categoryDistribution; }
        public void setCategoryDistribution(List<CategoryStatDto> categoryDistribution) { this.categoryDistribution = categoryDistribution; }
        public List<DailyStatDto> getDailyTrends() { return dailyTrends; }
        public void setDailyTrends(List<DailyStatDto> dailyTrends) { this.dailyTrends = dailyTrends; }
    }

    public static class DashboardResponse {
        private LocalDate today;
        private int currentMonth;
        private int currentYear;
        private DashboardSummaryDto summary;
        private DashboardChartsDto charts;
        private List<ExpenseDtos.ExpenseDto> recentTransactions;

        public LocalDate getToday() { return today; }
        public void setToday(LocalDate today) { this.today = today; }
        public int getCurrentMonth() { return currentMonth; }
        public void setCurrentMonth(int currentMonth) { this.currentMonth = currentMonth; }
        public int getCurrentYear() { return currentYear; }
        public void setCurrentYear(int currentYear) { this.currentYear = currentYear; }
        public DashboardSummaryDto getSummary() { return summary; }
        public void setSummary(DashboardSummaryDto summary) { this.summary = summary; }
        public DashboardChartsDto getCharts() { return charts; }
        public void setCharts(DashboardChartsDto charts) { this.charts = charts; }
        public List<ExpenseDtos.ExpenseDto> getRecentTransactions() { return recentTransactions; }
        public void setRecentTransactions(List<ExpenseDtos.ExpenseDto> recentTransactions) { this.recentTransactions = recentTransactions; }
    }

    public static class MonthlyReportResponse {
        private int month;
        private int year;
        private int daysInMonth;
        private BigDecimal totalSpending;
        private int transactionCount;
        private BigDecimal averageDailySpending;
        private BigDecimal averageActiveDaySpending;
        private int activeDaysCount;
        private DaySummaryDto highestSpendingDay;
        private DaySummaryDto lowestSpendingDay;
        private CategoryStatDto mostUsedCategory;
        private List<CategoryStatDto> categoryBreakdown;
        private List<DailyStatDto> dailyBreakdown;
        private List<DateGroupDto> dateGroups;

        public int getMonth() { return month; }
        public void setMonth(int month) { this.month = month; }
        public int getYear() { return year; }
        public void setYear(int year) { this.year = year; }
        public int getDaysInMonth() { return daysInMonth; }
        public void setDaysInMonth(int daysInMonth) { this.daysInMonth = daysInMonth; }
        public BigDecimal getTotalSpending() { return totalSpending; }
        public void setTotalSpending(BigDecimal totalSpending) { this.totalSpending = totalSpending; }
        public int getTransactionCount() { return transactionCount; }
        public void setTransactionCount(int transactionCount) { this.transactionCount = transactionCount; }
        public BigDecimal getAverageDailySpending() { return averageDailySpending; }
        public void setAverageDailySpending(BigDecimal averageDailySpending) { this.averageDailySpending = averageDailySpending; }
        public BigDecimal getAverageActiveDaySpending() { return averageActiveDaySpending; }
        public void setAverageActiveDaySpending(BigDecimal averageActiveDaySpending) { this.averageActiveDaySpending = averageActiveDaySpending; }
        public int getActiveDaysCount() { return activeDaysCount; }
        public void setActiveDaysCount(int activeDaysCount) { this.activeDaysCount = activeDaysCount; }
        public DaySummaryDto getHighestSpendingDay() { return highestSpendingDay; }
        public void setHighestSpendingDay(DaySummaryDto highestSpendingDay) { this.highestSpendingDay = highestSpendingDay; }
        public DaySummaryDto getLowestSpendingDay() { return lowestSpendingDay; }
        public void setLowestSpendingDay(DaySummaryDto lowestSpendingDay) { this.lowestSpendingDay = lowestSpendingDay; }
        public CategoryStatDto getMostUsedCategory() { return mostUsedCategory; }
        public void setMostUsedCategory(CategoryStatDto mostUsedCategory) { this.mostUsedCategory = mostUsedCategory; }
        public List<CategoryStatDto> getCategoryBreakdown() { return categoryBreakdown; }
        public void setCategoryBreakdown(List<CategoryStatDto> categoryBreakdown) { this.categoryBreakdown = categoryBreakdown; }
        public List<DailyStatDto> getDailyBreakdown() { return dailyBreakdown; }
        public void setDailyBreakdown(List<DailyStatDto> dailyBreakdown) { this.dailyBreakdown = dailyBreakdown; }
        public List<DateGroupDto> getDateGroups() { return dateGroups; }
        public void setDateGroups(List<DateGroupDto> dateGroups) { this.dateGroups = dateGroups; }
    }

    public static class YearlyReportResponse {
        private int year;
        private BigDecimal totalSpending;
        private BigDecimal prevYearTotalSpending;
        private long transactionCount;
        private BigDecimal averageMonthlySpending;
        private int activeMonths;
        private MonthSummaryDto highestSpendingMonth;
        private MonthSummaryDto lowestSpendingMonth;
        private List<MonthlyPointDto> monthlyBreakdown;
        private List<CategoryStatDto> categoryAnalysis;

        public int getYear() { return year; }
        public void setYear(int year) { this.year = year; }
        public BigDecimal getTotalSpending() { return totalSpending; }
        public void setTotalSpending(BigDecimal totalSpending) { this.totalSpending = totalSpending; }
        public BigDecimal getPrevYearTotalSpending() { return prevYearTotalSpending; }
        public void setPrevYearTotalSpending(BigDecimal prevYearTotalSpending) { this.prevYearTotalSpending = prevYearTotalSpending; }
        public long getTransactionCount() { return transactionCount; }
        public void setTransactionCount(long transactionCount) { this.transactionCount = transactionCount; }
        public BigDecimal getAverageMonthlySpending() { return averageMonthlySpending; }
        public void setAverageMonthlySpending(BigDecimal averageMonthlySpending) { this.averageMonthlySpending = averageMonthlySpending; }
        public int getActiveMonths() { return activeMonths; }
        public void setActiveMonths(int activeMonths) { this.activeMonths = activeMonths; }
        public MonthSummaryDto getHighestSpendingMonth() { return highestSpendingMonth; }
        public void setHighestSpendingMonth(MonthSummaryDto highestSpendingMonth) { this.highestSpendingMonth = highestSpendingMonth; }
        public MonthSummaryDto getLowestSpendingMonth() { return lowestSpendingMonth; }
        public void setLowestSpendingMonth(MonthSummaryDto lowestSpendingMonth) { this.lowestSpendingMonth = lowestSpendingMonth; }
        public List<MonthlyPointDto> getMonthlyBreakdown() { return monthlyBreakdown; }
        public void setMonthlyBreakdown(List<MonthlyPointDto> monthlyBreakdown) { this.monthlyBreakdown = monthlyBreakdown; }
        public List<CategoryStatDto> getCategoryAnalysis() { return categoryAnalysis; }
        public void setCategoryAnalysis(List<CategoryStatDto> categoryAnalysis) { this.categoryAnalysis = categoryAnalysis; }
    }

    public static class WeeklyReportResponse {
        private LocalDate startDate;
        private LocalDate endDate;
        private BigDecimal totalSpent;
        private long transactionCount;
        private List<DailyStatDto> days;

        public WeeklyReportResponse(LocalDate startDate, LocalDate endDate, BigDecimal totalSpent, long transactionCount, List<DailyStatDto> days) {
            this.startDate = startDate;
            this.endDate = endDate;
            this.totalSpent = totalSpent;
            this.transactionCount = transactionCount;
            this.days = days;
        }

        public LocalDate getStartDate() { return startDate; }
        public LocalDate getEndDate() { return endDate; }
        public BigDecimal getTotalSpent() { return totalSpent; }
        public long getTransactionCount() { return transactionCount; }
        public List<DailyStatDto> getDays() { return days; }
    }

    public static class CategoryAnalyticsResponse {
        private BigDecimal totalSpending;
        private List<CategoryStatDto> categories;

        public CategoryAnalyticsResponse(BigDecimal totalSpending, List<CategoryStatDto> categories) {
            this.totalSpending = totalSpending;
            this.categories = categories;
        }

        public BigDecimal getTotalSpending() { return totalSpending; }
        public List<CategoryStatDto> getCategories() { return categories; }
    }
}
