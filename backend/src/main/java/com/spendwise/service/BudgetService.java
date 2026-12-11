package com.spendwise.service;

import com.spendwise.dto.BudgetDtos.*;
import com.spendwise.entity.Budget;
import com.spendwise.entity.CategoryBudget;
import com.spendwise.entity.User;
import com.spendwise.exception.ApiException;
import com.spendwise.repository.BudgetRepository;
import com.spendwise.repository.ExpenseRepository;
import com.spendwise.repository.UserRepository;
import com.spendwise.util.MoneyUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    public BudgetService(
        BudgetRepository budgetRepository,
        ExpenseRepository expenseRepository,
        UserRepository userRepository
    ) {
        this.budgetRepository = budgetRepository;
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BudgetDto upsertBudget(Long userId, BudgetRequest req) {
        Budget budget = budgetRepository.findByUserIdAndYearAndMonth(userId, req.getYear(), req.getMonth())
            .orElseGet(() -> {
                User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
                Budget b = new Budget();
                b.setUser(user);
                b.setMonth(req.getMonth());
                b.setYear(req.getYear());
                return b;
            });

        budget.setTotalBudget(req.getTotalBudget().setScale(2, RoundingMode.HALF_UP));
        budget.replaceCategoryBudgets(sanitizeCategoryBudgets(req.getCategoryBudgets()));
        budget = budgetRepository.save(budget);

        return enrichBudget(budget, userId);
    }

    @Transactional(readOnly = true)
    public BudgetQueryResponse getBudgetForMonth(Long userId, int month, int year) {
        Optional<Budget> opt = budgetRepository.findByUserIdAndYearAndMonth(userId, year, month);
        if (opt.isPresent()) {
            return new BudgetQueryResponse(enrichBudget(opt.get(), userId), null);
        }

        YearMonth ym = YearMonth.of(year, month);
        List<Object[]> rows = expenseRepository.aggregateCategoryByUserAndDateRange(
            userId, ym.atDay(1), ym.atEndOfMonth()
        );
        BigDecimal totalSpent = BigDecimal.ZERO;
        List<CategorySpentDto> spentList = new ArrayList<>();
        for (Object[] row : rows) {
            BigDecimal s = ((BigDecimal) row[1]).setScale(2, RoundingMode.HALF_UP);
            long c = ((Number) row[2]).longValue();
            totalSpent = totalSpent.add(s);
            spentList.add(new CategorySpentDto((String) row[0], s, c));
        }

        MonthSpendingDto spending = new MonthSpendingDto(
            month, year, totalSpent.setScale(2, RoundingMode.HALF_UP), spentList
        );
        return new BudgetQueryResponse(null, spending);
    }

    @Transactional(readOnly = true)
    public List<BudgetDto> getAllBudgets(Long userId) {
        return budgetRepository.findByUserIdOrderByYearDescMonthDesc(userId).stream()
            .map(b -> enrichBudget(b, userId))
            .toList();
    }

    @Transactional
    public BudgetDto updateBudget(Long userId, Long budgetId, BudgetRequest req) {
        Budget budget = budgetRepository.findByIdAndUserId(budgetId, userId)
            .orElseThrow(() -> new ApiException("Budget not found", HttpStatus.NOT_FOUND));

        budget.setTotalBudget(req.getTotalBudget().setScale(2, RoundingMode.HALF_UP));
        budget.replaceCategoryBudgets(sanitizeCategoryBudgets(req.getCategoryBudgets()));
        return enrichBudget(budgetRepository.save(budget), userId);
    }

    @Transactional
    public void deleteBudget(Long userId, Long budgetId) {
        Budget budget = budgetRepository.findByIdAndUserId(budgetId, userId)
            .orElseThrow(() -> new ApiException("Budget not found", HttpStatus.NOT_FOUND));
        budgetRepository.delete(budget);
    }

    private List<CategoryBudget> sanitizeCategoryBudgets(List<CategoryBudgetInput> inputs) {
        if (inputs == null) return List.of();
        Map<String, BigDecimal> dedup = new LinkedHashMap<>();
        for (CategoryBudgetInput input : inputs) {
            if (input.getCategory() != null && !input.getCategory().isBlank() && input.getLimit() != null) {
                dedup.put(input.getCategory().trim(), input.getLimit().setScale(2, RoundingMode.HALF_UP));
            }
        }
        return dedup.entrySet().stream()
            .map(e -> new CategoryBudget(e.getKey(), e.getValue()))
            .toList();
    }

    private BudgetDto enrichBudget(Budget b, Long userId) {
        YearMonth ym = YearMonth.of(b.getYear(), b.getMonth());
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        List<Object[]> rows = expenseRepository.aggregateCategoryByUserAndDateRange(userId, start, end);
        Map<String, CategorySpentDto> spentMap = new LinkedHashMap<>();
        BigDecimal totalSpent = BigDecimal.ZERO;

        for (Object[] row : rows) {
            String cat = (String) row[0];
            BigDecimal catSpent = ((BigDecimal) row[1]).setScale(2, RoundingMode.HALF_UP);
            long count = ((Number) row[2]).longValue();
            totalSpent = totalSpent.add(catSpent);
            spentMap.put(cat, new CategorySpentDto(cat, catSpent, count));
        }
        totalSpent = totalSpent.setScale(2, RoundingMode.HALF_UP);

        BigDecimal remaining = b.getTotalBudget().subtract(totalSpent).setScale(2, RoundingMode.HALF_UP);
        double pct = MoneyUtil.percentage(totalSpent, b.getTotalBudget());

        List<CategoryBudgetInput> cbInputs = new ArrayList<>();
        List<CategoryProgressDto> catProgress = new ArrayList<>();

        for (CategoryBudget cb : b.getCategoryBudgets()) {
            CategoryBudgetInput input = new CategoryBudgetInput();
            input.setCategory(cb.getCategory());
            input.setLimit(cb.getLimitAmount());
            cbInputs.add(input);

            BigDecimal catSpent = spentMap.containsKey(cb.getCategory())
                ? spentMap.get(cb.getCategory()).getSpent()
                : MoneyUtil.scale2(null);
            BigDecimal catRem = cb.getLimitAmount().subtract(catSpent).setScale(2, RoundingMode.HALF_UP);
            double catPct = MoneyUtil.percentage(catSpent, cb.getLimitAmount());

            catProgress.add(new CategoryProgressDto(
                cb.getCategory(),
                cb.getLimitAmount(),
                catSpent,
                catRem,
                catPct,
                resolveStatus(catSpent, cb.getLimitAmount())
            ));
        }

        BudgetDto dto = new BudgetDto();
        dto.setId(b.getId());
        dto.setMonth(b.getMonth());
        dto.setYear(b.getYear());
        dto.setTotalBudget(b.getTotalBudget());
        dto.setCategoryBudgets(cbInputs);
        dto.setTotalSpent(totalSpent);
        dto.setRemaining(remaining);
        dto.setPercentage(pct);
        dto.setStatus(resolveStatus(totalSpent, b.getTotalBudget()));
        dto.setCategoryProgress(catProgress);
        dto.setSpentByCategory(new ArrayList<>(spentMap.values()));
        dto.setCreatedAt(b.getCreatedAt());
        dto.setUpdatedAt(b.getUpdatedAt());
        return dto;
    }

    private String resolveStatus(BigDecimal spent, BigDecimal limit) {
        if (limit.compareTo(BigDecimal.ZERO) <= 0) {
            return spent.compareTo(BigDecimal.ZERO) > 0 ? "exceeded" : "ok";
        }
        double pct = MoneyUtil.percentage(spent, limit);
        if (pct >= 100.0) return "exceeded";
        if (pct >= 80.0) return "warning";
        return "ok";
    }
}
