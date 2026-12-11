package com.spendwise.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class BudgetDtos {

    public static class CategoryBudgetInput {
        @NotBlank(message = "Category name is required")
        private String category;

        @NotNull(message = "Category budget limit is required")
        @DecimalMin(value = "0.0", message = "Category limit cannot be negative")
        private BigDecimal limit;

        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }
        public BigDecimal getLimit() { return limit; }
        public void setLimit(BigDecimal limit) { this.limit = limit; }
    }

    public static class BudgetRequest {
        @NotNull(message = "Month is required")
        @Min(value = 1, message = "Month must be between 1 and 12")
        @Max(value = 12, message = "Month must be between 1 and 12")
        private Integer month;

        @NotNull(message = "Year is required")
        @Min(value = 2000, message = "Year must be 2000 or later")
        @Max(value = 2100, message = "Year must be 2100 or earlier")
        private Integer year;

        @NotNull(message = "Total monthly budget is required")
        @DecimalMin(value = "0.0", message = "Total budget cannot be negative")
        private BigDecimal totalBudget;

        @Valid
        private List<CategoryBudgetInput> categoryBudgets;

        public Integer getMonth() { return month; }
        public void setMonth(Integer month) { this.month = month; }
        public Integer getYear() { return year; }
        public void setYear(Integer year) { this.year = year; }
        public BigDecimal getTotalBudget() { return totalBudget; }
        public void setTotalBudget(BigDecimal totalBudget) { this.totalBudget = totalBudget; }
        public List<CategoryBudgetInput> getCategoryBudgets() { return categoryBudgets; }
        public void setCategoryBudgets(List<CategoryBudgetInput> categoryBudgets) { this.categoryBudgets = categoryBudgets; }
    }

    public static class CategoryProgressDto {
        private String category;
        private BigDecimal limit;
        private BigDecimal spent;
        private BigDecimal remaining;
        private double percentage;
        private String status;

        public CategoryProgressDto(String category, BigDecimal limit, BigDecimal spent, BigDecimal remaining, double percentage, String status) {
            this.category = category;
            this.limit = limit;
            this.spent = spent;
            this.remaining = remaining;
            this.percentage = percentage;
            this.status = status;
        }

        public String getCategory() { return category; }
        public BigDecimal getLimit() { return limit; }
        public BigDecimal getSpent() { return spent; }
        public BigDecimal getRemaining() { return remaining; }
        public double getPercentage() { return percentage; }
        public String getStatus() { return status; }
    }

    public static class CategorySpentDto {
        private String category;
        private BigDecimal spent;
        private long count;

        public CategorySpentDto(String category, BigDecimal spent, long count) {
            this.category = category;
            this.spent = spent;
            this.count = count;
        }

        public String getCategory() { return category; }
        public BigDecimal getSpent() { return spent; }
        public long getCount() { return count; }
    }

    public static class BudgetDto {
        private Long id;
        private Integer month;
        private Integer year;
        private BigDecimal totalBudget;
        private List<CategoryBudgetInput> categoryBudgets;
        private BigDecimal totalSpent;
        private BigDecimal remaining;
        private double percentage;
        private String status;
        private List<CategoryProgressDto> categoryProgress;
        private List<CategorySpentDto> spentByCategory;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Integer getMonth() { return month; }
        public void setMonth(Integer month) { this.month = month; }
        public Integer getYear() { return year; }
        public void setYear(Integer year) { this.year = year; }
        public BigDecimal getTotalBudget() { return totalBudget; }
        public void setTotalBudget(BigDecimal totalBudget) { this.totalBudget = totalBudget; }
        public List<CategoryBudgetInput> getCategoryBudgets() { return categoryBudgets; }
        public void setCategoryBudgets(List<CategoryBudgetInput> categoryBudgets) { this.categoryBudgets = categoryBudgets; }
        public BigDecimal getTotalSpent() { return totalSpent; }
        public void setTotalSpent(BigDecimal totalSpent) { this.totalSpent = totalSpent; }
        public BigDecimal getRemaining() { return remaining; }
        public void setRemaining(BigDecimal remaining) { this.remaining = remaining; }
        public double getPercentage() { return percentage; }
        public void setPercentage(double percentage) { this.percentage = percentage; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public List<CategoryProgressDto> getCategoryProgress() { return categoryProgress; }
        public void setCategoryProgress(List<CategoryProgressDto> categoryProgress) { this.categoryProgress = categoryProgress; }
        public List<CategorySpentDto> getSpentByCategory() { return spentByCategory; }
        public void setSpentByCategory(List<CategorySpentDto> spentByCategory) { this.spentByCategory = spentByCategory; }
        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
        public LocalDateTime getUpdatedAt() { return updatedAt; }
        public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    }

    public static class MonthSpendingDto {
        private int month;
        private int year;
        private BigDecimal totalSpent;
        private List<CategorySpentDto> spentByCategory;

        public MonthSpendingDto(int month, int year, BigDecimal totalSpent, List<CategorySpentDto> spentByCategory) {
            this.month = month;
            this.year = year;
            this.totalSpent = totalSpent;
            this.spentByCategory = spentByCategory;
        }

        public int getMonth() { return month; }
        public int getYear() { return year; }
        public BigDecimal getTotalSpent() { return totalSpent; }
        public List<CategorySpentDto> getSpentByCategory() { return spentByCategory; }
    }

    public static class BudgetQueryResponse {
        private BudgetDto budget;
        private MonthSpendingDto monthSpending;

        public BudgetQueryResponse(BudgetDto budget, MonthSpendingDto monthSpending) {
            this.budget = budget;
            this.monthSpending = monthSpending;
        }

        public BudgetDto getBudget() { return budget; }
        public MonthSpendingDto getMonthSpending() { return monthSpending; }
    }
}
