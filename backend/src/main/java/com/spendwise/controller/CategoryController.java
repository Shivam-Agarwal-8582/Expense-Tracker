package com.spendwise.controller;

import com.spendwise.dto.ApiResponse;
import com.spendwise.dto.CategoryDtos.CategoryDto;
import com.spendwise.dto.CategoryDtos.CategoryRequest;
import com.spendwise.security.UserPrincipal;
import com.spendwise.service.CategoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public ApiResponse<Map<String, Object>> getCategories(@AuthenticationPrincipal UserPrincipal principal) {
        List<CategoryDto> categories = categoryService.getUserCategories(principal.getId());
        return ApiResponse.ok(
            "Categories fetched",
            Map.of("count", categories.size(), "categories", categories)
        );
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> createCategory(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody CategoryRequest request
    ) {
        CategoryDto created = categoryService.createCategory(principal.getId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Category created successfully", Map.of("category", created)));
    }

    @PutMapping("/{id}")
    public ApiResponse<Map<String, Object>> updateCategory(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long id,
        @Valid @RequestBody CategoryRequest request
    ) {
        CategoryDto updated = categoryService.updateCategory(principal.getId(), id, request);
        return ApiResponse.ok("Category updated successfully", Map.of("category", updated));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Map<String, Object>> deleteCategory(
        @AuthenticationPrincipal UserPrincipal principal,
        @PathVariable Long id
    ) {
        categoryService.deleteCategory(principal.getId(), id);
        return ApiResponse.ok("Category deleted successfully", Map.of("id", id));
    }
}
