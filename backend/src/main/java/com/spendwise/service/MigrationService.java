package com.spendwise.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spendwise.entity.*;
import com.spendwise.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class MigrationService {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ExpenseRepository expenseRepository;
    private final BudgetRepository budgetRepository;
    private final ObjectMapper objectMapper;

    public MigrationService(
        UserRepository userRepository,
        CategoryRepository categoryRepository,
        ExpenseRepository expenseRepository,
        BudgetRepository budgetRepository,
        ObjectMapper objectMapper
    ) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.expenseRepository = expenseRepository;
        this.budgetRepository = budgetRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Map<String, Object> importFromJson(String jsonContent) throws Exception {
        JsonNode root = objectMapper.readTree(jsonContent);
        Map<String, User> userIdMap = new HashMap<>();

        int usersImported = 0;
        int usersSkipped = 0;
        int categoriesImported = 0;
        int expensesImported = 0;
        int budgetsImported = 0;

        for (JsonNode uNode : root.path("users")) {
            String legacyId = uNode.path("legacyId").asText();
            String email = uNode.path("email").asText("").trim().toLowerCase();
            if (email.isBlank()) {
                usersSkipped++;
                continue;
            }
            Optional<User> existing = userRepository.findByEmailIgnoreCase(email);
            if (existing.isPresent()) {
                userIdMap.put(legacyId, existing.get());
                usersSkipped++;
                continue;
            }
            User u = new User();
            u.setFullName(uNode.path("fullName").asText("SpendWise User"));
            u.setEmail(email);
            u.setPassword(uNode.path("passwordHash").asText(""));
            u.setCurrency(uNode.path("currency").asText("INR"));
            u.setTheme(uNode.path("theme").asText("light"));
            u = userRepository.save(u);
            userIdMap.put(legacyId, u);
            usersImported++;
        }

        for (JsonNode cNode : root.path("categories")) {
            User owner = userIdMap.get(cNode.path("legacyUserId").asText());
            String name = cNode.path("name").asText("").trim();
            if (owner == null || name.isBlank()) continue;
            if (categoryRepository.existsByUserIdAndNameIgnoreCase(owner.getId(), name)) continue;

            Category c = new Category();
            c.setUser(owner);
            c.setName(name);
            c.setIcon(cNode.path("icon").asText("Tag"));
            c.setColor(cNode.path("color").asText("#4F46E5"));
            c.setIsDefault(cNode.path("isDefault").asBoolean(false));
            categoryRepository.save(c);
            categoriesImported++;
        }

        for (JsonNode eNode : root.path("expenses")) {
            User owner = userIdMap.get(eNode.path("legacyUserId").asText());
            String dateStr = eNode.path("expenseDate").asText("");
            if (owner == null || dateStr.isBlank()) continue;

            Expense e = new Expense();
            e.setUser(owner);
            e.setTitle(eNode.path("title").asText("Expense"));
            e.setAmount(new BigDecimal(eNode.path("amount").asText("0")).setScale(2, RoundingMode.HALF_UP));
            e.setCategory(eNode.path("category").asText("Other"));
            e.setDescription(eNode.path("description").asText(""));
            e.setExpenseDate(LocalDate.parse(dateStr));
            e.setPaymentMethod(eNode.path("paymentMethod").asText("UPI"));
            expenseRepository.save(e);
            expensesImported++;
        }

        for (JsonNode bNode : root.path("budgets")) {
            User owner = userIdMap.get(bNode.path("legacyUserId").asText());
            if (owner == null) continue;
            int month = bNode.path("month").asInt();
            int year = bNode.path("year").asInt();
            if (budgetRepository.findByUserIdAndYearAndMonth(owner.getId(), year, month).isPresent()) {
                continue;
            }

            Budget b = new Budget();
            b.setUser(owner);
            b.setMonth(month);
            b.setYear(year);
            b.setTotalBudget(new BigDecimal(bNode.path("totalBudget").asText("0")).setScale(2, RoundingMode.HALF_UP));
            List<CategoryBudget> cbList = new ArrayList<>();
            for (JsonNode cbNode : bNode.path("categoryBudgets")) {
                cbList.add(new CategoryBudget(
                    cbNode.path("category").asText(),
                    new BigDecimal(cbNode.path("limitAmount").asText("0")).setScale(2, RoundingMode.HALF_UP)
                ));
            }
            b.replaceCategoryBudgets(cbList);
            budgetRepository.save(b);
            budgetsImported++;
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("usersImported", usersImported);
        summary.put("usersSkipped", usersSkipped);
        summary.put("categoriesImported", categoriesImported);
        summary.put("expensesImported", expensesImported);
        summary.put("budgetsImported", budgetsImported);
        summary.put("totalUsersInH2", userRepository.count());
        summary.put("totalExpensesInH2", expenseRepository.count());
        return summary;
    }
}
