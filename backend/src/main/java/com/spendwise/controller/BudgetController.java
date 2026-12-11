package com.spendwise.controller;

import com.spendwise.dto.ApiResponse;
import com.spendwise.dto.BudgetDtos.*;
import com.spendwise.security.UserPrincipal;
import com.spendwise.service.BudgetService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> upsertBudget(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody BudgetRequest request
    ) {
        BudgetDto saved = budgetService.upsertBudget(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Budget saved successfully", Map.of("budget", saved)));
    }

    @GetMapping
    public ApiResponse<Object> getBudgets(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) Integer year
    ) {
        if (month != null && year != null) {
            return ApiResponse.ok("Budget fetched", budgetService.getBudgetForMonth(principal.getId(), month, year));
        }
        List<BudgetDto> budgets = budgetService.getAllBudgets(principal.getId());
        return ApiResponse.ok("Budgets fetched", Map.of("count", budgets.size(), "budgets", budgets));
    }

    @PutMapping("/{id}")
    public ApiResponse<Map<String, Object>> updateBudget(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long id,
        @Valid @RequestBody BudgetRequest request
    ) {
        BudgetDto updated = budgetService.updateBudget(principal.getId(), id, request);
        return ApiResponse.ok("Budget updated successfully", Map.of("budget", updated));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Map<String, Object>> deleteBudget(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long id
    ) {
        budgetService.deleteBudget(principal.getId(), id);
        return ApiResponse.ok("Budget deleted successfully", Map.of("id", id));
    }
}
