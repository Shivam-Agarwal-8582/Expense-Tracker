package com.spendwise.service;

import com.spendwise.dto.CategoryDtos.CategoryDto;
import com.spendwise.dto.CategoryDtos.CategoryRequest;
import com.spendwise.entity.Category;
import com.spendwise.entity.User;
import com.spendwise.exception.ApiException;
import com.spendwise.repository.CategoryRepository;
import com.spendwise.repository.ExpenseRepository;
import com.spendwise.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private record DefaultCat(String name, String icon, String color) {}

    private static final List<DefaultCat> DEFAULT_CATEGORIES = List.of(
        new DefaultCat("Food & Dining", "Utensils", "#F97316"),
        new DefaultCat("Groceries", "ShoppingCart", "#10B981"),
        new DefaultCat("Transportation", "Car", "#3B82F6"),
        new DefaultCat("Shopping", "ShoppingBag", "#EC4899"),
        new DefaultCat("Entertainment", "Film", "#8B5CF6"),
        new DefaultCat("Healthcare", "HeartPulse", "#EF4444"),
        new DefaultCat("Education", "GraduationCap", "#6366F1"),
        new DefaultCat("Bills & Utilities", "Receipt", "#EAB308"),
        new DefaultCat("Rent", "Home", "#14B8A6"),
        new DefaultCat("Travel", "Plane", "#06B6D4"),
        new DefaultCat("Personal Care", "Sparkles", "#D946EF"),
        new DefaultCat("Other", "Tag", "#64748B")
    );

    private final CategoryRepository categoryRepository;
    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    public CategoryService(
        CategoryRepository categoryRepository,
        ExpenseRepository expenseRepository,
        UserRepository userRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void seedDefaultCategories(User user) {
        if (categoryRepository.countByUserId(user.getId()) > 0) {
            return;
        }
        List<Category> docs = DEFAULT_CATEGORIES.stream().map(def -> {
            Category c = new Category();
            c.setUser(user);
            c.setName(def.name());
            c.setIcon(def.icon());
            c.setColor(def.color());
            c.setIsDefault(true);
            return c;
        }).toList();
        categoryRepository.saveAll(docs);
    }

    @Transactional
    public List<CategoryDto> getUserCategories(Long userId) {
        if (categoryRepository.countByUserId(userId) == 0) {
            User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
            seedDefaultCategories(user);
        }
        return categoryRepository.findByUserIdOrderByIsDefaultDescNameAsc(userId)
            .stream()
            .map(CategoryDto::from)
            .toList();
    }

    @Transactional
    public CategoryDto createCategory(Long userId, CategoryRequest req) {
        String trimmed = req.getName().trim();
        if (categoryRepository.existsByUserIdAndNameIgnoreCase(userId, trimmed)) {
            throw new ApiException("Category with this name already exists", HttpStatus.CONFLICT);
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        Category category = new Category();
        category.setUser(user);
        category.setName(trimmed);
        category.setIcon(req.getIcon() != null && !req.getIcon().isBlank() ? req.getIcon().trim() : "Tag");
        category.setColor(req.getColor() != null && !req.getColor().isBlank() ? req.getColor().trim() : "#4F46E5");
        category.setIsDefault(false);

        return CategoryDto.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDto updateCategory(Long userId, Long categoryId, CategoryRequest req) {
        Category category = categoryRepository.findByIdAndUserId(categoryId, userId)
            .orElseThrow(() -> new ApiException("Category not found", HttpStatus.NOT_FOUND));

        String oldName = category.getName();
        String newName = req.getName() != null ? req.getName().trim() : oldName;

        if (!newName.isBlank() && !newName.equals(oldName)) {
            if (categoryRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, newName, categoryId)) {
                throw new ApiException("Another category with this name already exists", HttpStatus.CONFLICT);
            }
            category.setName(newName);
            expenseRepository.renameCategoryForUser(userId, oldName, newName);
        }

        if (req.getIcon() != null && !req.getIcon().isBlank()) {
            category.setIcon(req.getIcon().trim());
        }
        if (req.getColor() != null && !req.getColor().isBlank()) {
            category.setColor(req.getColor().trim());
        }

        return CategoryDto.from(categoryRepository.save(category));
    }

    @Transactional
    public void deleteCategory(Long userId, Long categoryId) {
        Category category = categoryRepository.findByIdAndUserId(categoryId, userId)
            .orElseThrow(() -> new ApiException("Category not found", HttpStatus.NOT_FOUND));

        if ("Other".equalsIgnoreCase(category.getName())) {
            throw new ApiException("The default \"Other\" category cannot be deleted", HttpStatus.BAD_REQUEST);
        }

        categoryRepository.delete(category);
    }
}
