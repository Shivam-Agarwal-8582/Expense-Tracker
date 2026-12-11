package com.spendwise.repository;

import com.spendwise.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long>, JpaSpecificationExecutor<Expense> {

    Optional<Expense> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);

    List<Expense> findTop8ByUserIdOrderByExpenseDateDescCreatedAtDesc(Long userId);

    List<Expense> findByUserIdAndExpenseDateBetweenOrderByExpenseDateDescCreatedAtDesc(
        Long userId, LocalDate startDate, LocalDate endDate
    );

    Optional<Expense> findTopByUserIdAndExpenseDateBetweenOrderByAmountDescExpenseDateDesc(
        Long userId, LocalDate startDate, LocalDate endDate
    );

    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM Expense e WHERE e.user.id = :userId AND e.expenseDate BETWEEN :start AND :end")
    BigDecimal sumAmountByUserAndDateRange(@Param("userId") Long userId, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT COUNT(e) FROM Expense e WHERE e.user.id = :userId AND e.expenseDate BETWEEN :start AND :end")
    long countByUserAndDateRange(@Param("userId") Long userId, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT e.expenseDate, SUM(e.amount), COUNT(e) FROM Expense e " +
           "WHERE e.user.id = :userId AND e.expenseDate BETWEEN :start AND :end " +
           "GROUP BY e.expenseDate ORDER BY e.expenseDate ASC")
    List<Object[]> aggregateDailyByUserAndDateRange(@Param("userId") Long userId, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT MONTH(e.expenseDate), SUM(e.amount), COUNT(e) FROM Expense e " +
           "WHERE e.user.id = :userId AND e.expenseDate BETWEEN :start AND :end " +
           "GROUP BY MONTH(e.expenseDate) ORDER BY MONTH(e.expenseDate) ASC")
    List<Object[]> aggregateMonthlyByUserAndDateRange(@Param("userId") Long userId, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT e.category, SUM(e.amount), COUNT(e) FROM Expense e " +
           "WHERE e.user.id = :userId AND e.expenseDate BETWEEN :start AND :end " +
           "GROUP BY e.category ORDER BY SUM(e.amount) DESC")
    List<Object[]> aggregateCategoryByUserAndDateRange(@Param("userId") Long userId, @Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("SELECT e.category, SUM(e.amount), COUNT(e) FROM Expense e " +
           "WHERE e.user.id = :userId GROUP BY e.category ORDER BY SUM(e.amount) DESC")
    List<Object[]> aggregateCategoryAllTimeByUser(@Param("userId") Long userId);

    @Modifying
    @Query("UPDATE Expense e SET e.category = :newName WHERE e.user.id = :userId AND e.category = :oldName")
    int renameCategoryForUser(@Param("userId") Long userId, @Param("oldName") String oldName, @Param("newName") String newName);
}
