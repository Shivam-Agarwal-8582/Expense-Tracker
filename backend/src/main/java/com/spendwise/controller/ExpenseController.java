package com.spendwise.controller;

import com.spendwise.dto.ApiResponse;
import com.spendwise.dto.ExpenseDtos.*;
import com.spendwise.security.UserPrincipal;
import com.spendwise.service.ExpenseService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/expenses")
public class ExpenseController {

    private final ExpenseService expenseService;

    public ExpenseController(ExpenseService expenseService) {
        this.expenseService = expenseService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> createExpense(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody ExpenseRequest request
    ) {
        ExpenseDto created = expenseService.createExpense(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Expense added successfully", Map.of("expense", created)));
    }

    @GetMapping
    public ApiResponse<ExpenseListResponse> getExpenses(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) String search,
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String paymentMethod,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) Integer year,
        @RequestParam(defaultValue = "newest") String sort,
        @RequestParam(required = false) Integer page,
        @RequestParam(required = false) Integer size
    ) {
        ExpenseListResponse data = expenseService.getExpenses(
            principal.getId(), search, category, paymentMethod, startDate, endDate, month, year, sort, page, size
        );
        return ApiResponse.ok("Expenses fetched successfully", data);
    }

    @GetMapping("/{id}")
    public ApiResponse<Map<String, Object>> getExpenseById(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long id
    ) {
        ExpenseDto expense = expenseService.getExpenseById(principal.getId(), id);
        return ApiResponse.ok("Expense fetched successfully", Map.of("expense", expense));
    }

    @PutMapping("/{id}")
    public ApiResponse<Map<String, Object>> updateExpense(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long id,
        @Valid @RequestBody ExpenseRequest request
    ) {
        ExpenseDto updated = expenseService.updateExpense(principal.getId(), id, request);
        return ApiResponse.ok("Expense updated successfully", Map.of("expense", updated));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Map<String, Object>> deleteExpense(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long id
    ) {
        expenseService.deleteExpense(principal.getId(), id);
        return ApiResponse.ok("Expense deleted successfully", Map.of("id", id));
    }
}
