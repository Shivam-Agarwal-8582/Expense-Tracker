package com.spendwise;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.spendwise.entity.User;
import com.spendwise.repository.UserRepository;
import com.spendwise.service.MigrationService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SpendWiseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MigrationService migrationService;

    @Test
    void fullEndToEndSpendWiseWorkflow() throws Exception {
        String emailA = "alice_" + System.nanoTime() + "@example.com";
        String emailB = "bob_" + System.nanoTime() + "@example.com";

        // 1. Registration + HTTP-only JWT cookie + BCrypt hashing
        MvcResult regResult = mockMvc.perform(post("/api/auth/register")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "fullName", "Alice Sharma",
                    "email", emailA,
                    "password", "secret123",
                    "confirmPassword", "secret123"
                ))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.data.user.currency").value("INR"))
            .andReturn();

        Cookie cookieA = regResult.getResponse().getCookie("spendwise_token");
        assertThat(cookieA).isNotNull();
        assertThat(cookieA.isHttpOnly()).isTrue();

        User savedAlice = userRepository.findByEmailIgnoreCase(emailA).orElseThrow();
        assertThat(savedAlice.getPassword()).startsWith("$2");

        // 2. Verify /api/auth/me requires authentication and works with JWT cookie
        mockMvc.perform(get("/api/auth/me"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.user.email").value(emailA));

        // 3. Verify 12 default categories seeded + custom category CRUD
        MvcResult catsRes = mockMvc.perform(get("/api/categories").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.count").value(12))
            .andReturn();
        assertThat(catsRes.getResponse().getContentAsString()).contains("Food & Dining");

        MvcResult customCatRes = mockMvc.perform(post("/api/categories")
                .with(csrf())
                .cookie(cookieA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "name", "Subscriptions",
                    "icon", "Smartphone",
                    "color", "#4F46E5"
                ))))
            .andExpect(status().isCreated())
            .andReturn();
        long customCatId = objectMapper.readTree(customCatRes.getResponse().getContentAsString())
            .path("data").path("category").path("id").asLong();

        mockMvc.perform(put("/api/categories/" + customCatId)
                .with(csrf())
                .cookie(cookieA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("name", "Digital Apps"))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.category.name").value("Digital Apps"));

        // 4. Expense CRUD across 2026-12, 2026-11, and 2025-12
        MvcResult e1Res = mockMvc.perform(post("/api/expenses")
                .with(csrf())
                .cookie(cookieA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "title", "Breakfast",
                    "amount", 100,
                    "category", "Food & Dining",
                    "expenseDate", "2026-12-11",
                    "paymentMethod", "UPI",
                    "description", "Coffee"
                ))))
            .andExpect(status().isCreated())
            .andReturn();
        long e1Id = objectMapper.readTree(e1Res.getResponse().getContentAsString())
            .path("data").path("expense").path("id").asLong();

        MvcResult e2Res = mockMvc.perform(post("/api/expenses")
                .with(csrf())
                .cookie(cookieA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "title", "Groceries",
                    "amount", 800,
                    "category", "Groceries",
                    "expenseDate", "2026-12-15",
                    "paymentMethod", "Credit Card"
                ))))
            .andExpect(status().isCreated())
            .andReturn();
        long e2Id = objectMapper.readTree(e2Res.getResponse().getContentAsString())
            .path("data").path("expense").path("id").asLong();

        mockMvc.perform(post("/api/expenses")
                .with(csrf())
                .cookie(cookieA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "title", "November Rent",
                    "amount", 15000,
                    "category", "Rent",
                    "expenseDate", "2026-11-05",
                    "paymentMethod", "Net Banking"
                ))))
            .andExpect(status().isCreated());

        mockMvc.perform(post("/api/expenses")
                .with(csrf())
                .cookie(cookieA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "title", "2025 Flight",
                    "amount", 4500,
                    "category", "Travel",
                    "expenseDate", "2025-12-20",
                    "paymentMethod", "Credit Card"
                ))))
            .andExpect(status().isCreated());

        // Search, filter, and pagination
        mockMvc.perform(get("/api/expenses?search=Groceries&category=Groceries&sort=highest&page=0&size=5")
                .cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.count").value(1))
            .andExpect(jsonPath("$.data.totalAmount").value(800.0));

        // 5. Daily, Weekly, Dashboard, Monthly, Yearly, Category Analytics
        mockMvc.perform(get("/api/analytics/dashboard?today=2026-12-11").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.summary.totalToday").value(100.0))
            .andExpect(jsonPath("$.data.summary.totalThisMonth").value(900.0))
            .andExpect(jsonPath("$.data.summary.totalTransactions").value(4));

        mockMvc.perform(get("/api/analytics/daily?month=12&year=2026").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.days.length()").value(2));

        mockMvc.perform(get("/api/analytics/weekly?today=2026-12-11").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalSpent").value(100.0));

        mockMvc.perform(get("/api/analytics/monthly?month=12&year=2026").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalSpending").value(900.0))
            .andExpect(jsonPath("$.data.dateGroups.length()").value(2));

        mockMvc.perform(get("/api/analytics/yearly?year=2026").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalSpending").value(15900.0))
            .andExpect(jsonPath("$.data.prevYearTotalSpending").value(4500.0));

        mockMvc.perform(get("/api/analytics/category?month=12&year=2026").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalSpending").value(900.0));

        // 6. Budget management & status thresholds
        mockMvc.perform(post("/api/budgets")
                .with(csrf())
                .cookie(cookieA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "month", 12,
                    "year", 2026,
                    "totalBudget", 1000,
                    "categoryBudgets", new Object[]{Map.of("category", "Groceries", "limit", 500)}
                ))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.data.budget.totalSpent").value(900.0))
            .andExpect(jsonPath("$.data.budget.status").value("warning"))
            .andExpect(jsonPath("$.data.budget.categoryProgress[0].status").value("exceeded"));

        // 7. Edit expense immediately updates reports
        mockMvc.perform(put("/api/expenses/" + e1Id)
                .with(csrf())
                .cookie(cookieA)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "title", "Breakfast",
                    "amount", 250,
                    "category", "Food & Dining",
                    "expenseDate", "2026-12-11",
                    "paymentMethod", "UPI"
                ))))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/analytics/monthly?month=12&year=2026").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.totalSpending").value(1050.0));

        // 8. CSV and PDF exports
        MvcResult csvRes = mockMvc.perform(get("/api/exports/expenses/csv").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(content().contentTypeCompatibleWith("text/csv"))
            .andReturn();
        assertThat(csvRes.getResponse().getContentAsString()).contains("Breakfast", "Groceries");

        MvcResult mPdfRes = mockMvc.perform(get("/api/exports/monthly/pdf?month=12&year=2026").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_PDF))
            .andReturn();
        assertThat(mPdfRes.getResponse().getContentAsByteArray()).startsWith("%PDF".getBytes());

        MvcResult yPdfRes = mockMvc.perform(get("/api/exports/yearly/pdf?year=2026").cookie(cookieA))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_PDF))
            .andReturn();
        assertThat(yPdfRes.getResponse().getContentAsByteArray()).startsWith("%PDF".getBytes());

        // 9. User data isolation (User B cannot access/edit/delete User A's records)
        MvcResult regB = mockMvc.perform(post("/api/auth/register")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "fullName", "Bob Patel",
                    "email", emailB,
                    "password", "secret123",
                    "confirmPassword", "secret123"
                ))))
            .andExpect(status().isCreated())
            .andReturn();
        Cookie cookieB = regB.getResponse().getCookie("spendwise_token");

        mockMvc.perform(get("/api/expenses").cookie(cookieB))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.data.count").value(0));

        mockMvc.perform(get("/api/expenses/" + e2Id).cookie(cookieB))
            .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/expenses/" + e2Id).with(csrf()).cookie(cookieB))
            .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/categories/" + customCatId).with(csrf()).cookie(cookieB))
            .andExpect(status().isNotFound());

        // 10. Logout + Login + Forgot/Reset password
        MvcResult logoutRes = mockMvc.perform(post("/api/auth/logout").with(csrf()).cookie(cookieA))
            .andExpect(status().isOk())
            .andReturn();
        assertThat(logoutRes.getResponse().getCookie("spendwise_token").getMaxAge()).isZero();

        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "email", emailA,
                    "password", "secret123"
                ))))
            .andExpect(status().isOk())
            .andReturn();
        Cookie cookieA2 = loginRes.getResponse().getCookie("spendwise_token");
        assertThat(cookieA2).isNotNull();

        MvcResult forgotRes = mockMvc.perform(post("/api/auth/forgot-password")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", emailA))))
            .andExpect(status().isOk())
            .andReturn();
        JsonNode forgotJson = objectMapper.readTree(forgotRes.getResponse().getContentAsString());
        String resetToken = forgotJson.path("data").path("resetToken").asText();
        assertThat(resetToken).isNotBlank();

        mockMvc.perform(post("/api/auth/reset-password")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "token", resetToken,
                    "password", "newpass456",
                    "confirmPassword", "newpass456"
                ))))
            .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/login")
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "email", emailA,
                    "password", "newpass456"
                ))))
            .andExpect(status().isOk());

        // 11. Delete expense & verify deletion
        mockMvc.perform(delete("/api/expenses/" + e2Id).with(csrf()).cookie(cookieA2))
            .andExpect(status().isOk());
        mockMvc.perform(get("/api/expenses/" + e2Id).cookie(cookieA2))
            .andExpect(status().isNotFound());

        // 12. Migration service verification (including duplicate email skip)
        String sampleExportJson = """
            {
              "users": [
                { "legacyId": "u1", "fullName": "Migrated User", "email": "%s", "passwordHash": "$2a$10$hash", "currency": "INR", "theme": "light" },
                { "legacyId": "u2", "fullName": "Duplicate Alice", "email": "%s", "passwordHash": "$2a$10$hash" }
              ],
              "categories": [
                { "legacyId": "c1", "legacyUserId": "u1", "name": "Pets", "icon": "Tag", "color": "#10B981", "isDefault": false }
              ],
              "expenses": [
                { "legacyId": "ex1", "legacyUserId": "u1", "title": "Vet Visit", "amount": 1200, "category": "Pets", "expenseDate": "2026-10-10", "paymentMethod": "UPI" }
              ],
              "budgets": [
                { "legacyId": "b1", "legacyUserId": "u1", "month": 10, "year": 2026, "totalBudget": 5000, "categoryBudgets": [{ "category": "Pets", "limitAmount": 2000 }] }
              ]
            }
            """.formatted("migrated_" + System.nanoTime() + "@example.com", emailA);

        Map<String, Object> migrationResult = migrationService.importFromJson(sampleExportJson);
        assertThat(migrationResult.get("usersImported")).isEqualTo(1);
        assertThat(migrationResult.get("usersSkipped")).isEqualTo(1);
        assertThat(migrationResult.get("expensesImported")).isEqualTo(1);
        assertThat(migrationResult.get("budgetsImported")).isEqualTo(1);
    }
}
