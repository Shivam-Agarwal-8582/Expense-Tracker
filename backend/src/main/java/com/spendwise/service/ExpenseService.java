package com.spendwise.service;

import com.spendwise.dto.ExpenseDtos.*;
import com.spendwise.entity.Expense;
import com.spendwise.entity.User;
import com.spendwise.exception.ApiException;
import com.spendwise.repository.ExpenseRepository;
import com.spendwise.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    public ExpenseService(ExpenseRepository expenseRepository, UserRepository userRepository) {
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ExpenseDto createExpense(Long userId, ExpenseRequest req) {
        LocalDate date = req.resolveExpenseDate();
        if (date == null) {
            throw new ApiException("Please provide a valid expense date (YYYY-MM-DD)", HttpStatus.BAD_REQUEST);
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        Expense expense = new Expense();
        expense.setUser(user);
        expense.setTitle(req.getTitle().trim());
        expense.setAmount(req.getAmount().setScale(2, RoundingMode.HALF_UP));
        expense.setCategory(req.getCategory().trim());
        expense.setDescription(req.getDescription() != null ? req.getDescription().trim() : "");
        expense.setExpenseDate(date);
        expense.setPaymentMethod(req.getPaymentMethod() != null ? req.getPaymentMethod() : "UPI");

        return ExpenseDto.from(expenseRepository.save(expense));
    }

    @Transactional(readOnly = true)
    public ExpenseListResponse getExpenses(
        Long userId,
        String search,
        String category,
        String paymentMethod,
        LocalDate startDate,
        LocalDate endDate,
        Integer month,
        Integer year,
        String sortKey,
        Integer page,
        Integer size
    ) {
        Specification<Expense> spec = buildFilterSpec(
            userId, search, category, paymentMethod, startDate, endDate, month, year
        );
        Sort sort = resolveSort(sortKey);

        List<Expense> allMatching = expenseRepository.findAll(spec, sort);
        BigDecimal totalAmount = allMatching.stream()
            .map(Expense::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(2, RoundingMode.HALF_UP);

        if (page != null && size != null && size > 0) {
            int safePage = Math.max(0, page);
            Page<Expense> paged = expenseRepository.findAll(spec, PageRequest.of(safePage, size, sort));
            return new ExpenseListResponse(
                paged.getTotalElements(),
                totalAmount,
                paged.getNumber(),
                paged.getTotalPages(),
                paged.getContent().stream().map(ExpenseDto::from).toList()
            );
        }

        return new ExpenseListResponse(
            allMatching.size(),
            totalAmount,
            0,
            1,
            allMatching.stream().map(ExpenseDto::from).toList()
        );
    }

    @Transactional(readOnly = true)
    public ExpenseDto getExpenseById(Long userId, Long expenseId) {
        Expense expense = expenseRepository.findByIdAndUserId(expenseId, userId)
            .orElseThrow(() -> new ApiException("Expense not found", HttpStatus.NOT_FOUND));
        return ExpenseDto.from(expense);
    }

    @Transactional
    public ExpenseDto updateExpense(Long userId, Long expenseId, ExpenseRequest req) {
        Expense expense = expenseRepository.findByIdAndUserId(expenseId, userId)
            .orElseThrow(() -> new ApiException("Expense not found", HttpStatus.NOT_FOUND));

        LocalDate date = req.resolveExpenseDate();
        if (date == null) {
            throw new ApiException("Please provide a valid expense date (YYYY-MM-DD)", HttpStatus.BAD_REQUEST);
        }

        expense.setTitle(req.getTitle().trim());
        expense.setAmount(req.getAmount().setScale(2, RoundingMode.HALF_UP));
        expense.setCategory(req.getCategory().trim());
        expense.setDescription(req.getDescription() != null ? req.getDescription().trim() : "");
        expense.setExpenseDate(date);
        if (req.getPaymentMethod() != null) {
            expense.setPaymentMethod(req.getPaymentMethod());
        }

        return ExpenseDto.from(expenseRepository.save(expense));
    }

    @Transactional
    public void deleteExpense(Long userId, Long expenseId) {
        Expense expense = expenseRepository.findByIdAndUserId(expenseId, userId)
            .orElseThrow(() -> new ApiException("Expense not found", HttpStatus.NOT_FOUND));
        expenseRepository.delete(expense);
    }

    private Specification<Expense> buildFilterSpec(
        Long userId,
        String search,
        String category,
        String paymentMethod,
        LocalDate startDate,
        LocalDate endDate,
        Integer month,
        Integer year
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("user").get("id"), userId));

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("title")), pattern),
                    cb.like(cb.lower(root.get("description")), pattern)
                ));
            }

            if (category != null && !category.isBlank() && !"all".equalsIgnoreCase(category)) {
                predicates.add(cb.equal(root.get("category"), category.trim()));
            }

            if (paymentMethod != null && !paymentMethod.isBlank() && !"all".equalsIgnoreCase(paymentMethod)) {
                predicates.add(cb.equal(root.get("paymentMethod"), paymentMethod.trim()));
            }

            if (startDate != null || endDate != null) {
                if (startDate != null) {
                    predicates.add(cb.greaterThanOrEqualTo(root.get("expenseDate"), startDate));
                }
                if (endDate != null) {
                    predicates.add(cb.lessThanOrEqualTo(root.get("expenseDate"), endDate));
                }
            } else if (month != null && year != null) {
                YearMonth ym = YearMonth.of(year, month);
                predicates.add(cb.between(root.get("expenseDate"), ym.atDay(1), ym.atEndOfMonth()));
            } else if (year != null) {
                predicates.add(cb.between(
                    root.get("expenseDate"),
                    LocalDate.of(year, 1, 1),
                    LocalDate.of(year, 12, 31)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private Sort resolveSort(String sortKey) {
        if (sortKey == null) {
            return Sort.by(Sort.Order.desc("expenseDate"), Sort.Order.desc("createdAt"));
        }
        return switch (sortKey) {
            case "oldest" -> Sort.by(Sort.Order.asc("expenseDate"), Sort.Order.asc("createdAt"));
            case "highest" -> Sort.by(Sort.Order.desc("amount"), Sort.Order.desc("expenseDate"));
            case "lowest" -> Sort.by(Sort.Order.asc("amount"), Sort.Order.desc("expenseDate"));
            default -> Sort.by(Sort.Order.desc("expenseDate"), Sort.Order.desc("createdAt"));
        };
    }
}
