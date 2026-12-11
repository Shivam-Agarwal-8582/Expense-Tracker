package com.spendwise.dto;

import com.spendwise.entity.Expense;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class ExpenseDtos {

    public static class ExpenseRequest {
        @NotBlank(message = "Expense title is required")
        @Size(max = 120, message = "Title cannot exceed 120 characters")
        private String title;

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than 0")
        private BigDecimal amount;

        @NotBlank(message = "Category is required")
        @Size(max = 60, message = "Category cannot exceed 60 characters")
        private String category;

        @Size(max = 500, message = "Description cannot exceed 500 characters")
        private String description;

        private LocalDate date;
        private LocalDate expenseDate;

        @Pattern(
            regexp = "Cash|UPI|Credit Card|Debit Card|Net Banking|Other",
            message = "Invalid payment method"
        )
        private String paymentMethod = "UPI";

        public LocalDate resolveExpenseDate() {
            return expenseDate != null ? expenseDate : date;
        }

        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public BigDecimal getAmount() { return amount; }
        public void setAmount(BigDecimal amount) { this.amount = amount; }
        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public LocalDate getDate() { return date; }
        public void setDate(LocalDate date) { this.date = date; }
        public LocalDate getExpenseDate() { return expenseDate; }
        public void setExpenseDate(LocalDate expenseDate) { this.expenseDate = expenseDate; }
        public String getPaymentMethod() { return paymentMethod; }
        public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    }

    public static class ExpenseDto {
        private Long id;
        private String title;
        private BigDecimal amount;
        private String category;
        private String description;
        private LocalDate date;
        private LocalDate expenseDate;
        private String paymentMethod;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public static ExpenseDto from(Expense e) {
            ExpenseDto dto = new ExpenseDto();
            dto.id = e.getId();
            dto.title = e.getTitle();
            dto.amount = e.getAmount();
            dto.category = e.getCategory();
            dto.description = e.getDescription();
            dto.date = e.getExpenseDate();
            dto.expenseDate = e.getExpenseDate();
            dto.paymentMethod = e.getPaymentMethod();
            dto.createdAt = e.getCreatedAt();
            dto.updatedAt = e.getUpdatedAt();
            return dto;
        }

        public Long getId() { return id; }
        public String getTitle() { return title; }
        public BigDecimal getAmount() { return amount; }
        public String getCategory() { return category; }
        public String getDescription() { return description; }
        public LocalDate getDate() { return date; }
        public LocalDate getExpenseDate() { return expenseDate; }
        public String getPaymentMethod() { return paymentMethod; }
        public LocalDateTime getCreatedAt() { return createdAt; }
        public LocalDateTime getUpdatedAt() { return updatedAt; }
    }

    public static class ExpenseListResponse {
        private long count;
        private BigDecimal totalAmount;
        private Integer page;
        private Integer totalPages;
        private List<ExpenseDto> expenses;

        public ExpenseListResponse(long count, BigDecimal totalAmount, Integer page, Integer totalPages, List<ExpenseDto> expenses) {
            this.count = count;
            this.totalAmount = totalAmount;
            this.page = page;
            this.totalPages = totalPages;
            this.expenses = expenses;
        }

        public long getCount() { return count; }
        public BigDecimal getTotalAmount() { return totalAmount; }
        public Integer getPage() { return page; }
        public Integer getTotalPages() { return totalPages; }
        public List<ExpenseDto> getExpenses() { return expenses; }
    }
}
