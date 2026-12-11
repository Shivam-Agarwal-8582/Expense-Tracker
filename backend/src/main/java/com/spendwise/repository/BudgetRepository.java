package com.spendwise.repository;

import com.spendwise.entity.Budget;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    @EntityGraph(attributePaths = "categoryBudgets")
    Optional<Budget> findByUserIdAndYearAndMonth(Long userId, Integer year, Integer month);

    @EntityGraph(attributePaths = "categoryBudgets")
    List<Budget> findByUserIdOrderByYearDescMonthDesc(Long userId);

    @EntityGraph(attributePaths = "categoryBudgets")
    Optional<Budget> findByIdAndUserId(Long id, Long userId);
}
