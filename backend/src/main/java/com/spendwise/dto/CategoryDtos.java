package com.spendwise.dto;

import com.spendwise.entity.Category;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public class CategoryDtos {

    public static class CategoryRequest {
        @NotBlank(message = "Category name is required")
        @Size(max = 50, message = "Category name cannot exceed 50 characters")
        private String name;

        @Size(max = 40, message = "Icon name too long")
        private String icon = "Tag";

        @Size(max = 20, message = "Color code too long")
        private String color = "#4F46E5";

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getIcon() { return icon; }
        public void setIcon(String icon) { this.icon = icon; }
        public String getColor() { return color; }
        public void setColor(String color) { this.color = color; }
    }

    public static class CategoryDto {
        private Long id;
        private String name;
        private String icon;
        private String color;
        private boolean isDefault;
        private LocalDateTime createdAt;

        public static CategoryDto from(Category c) {
            CategoryDto dto = new CategoryDto();
            dto.id = c.getId();
            dto.name = c.getName();
            dto.icon = c.getIcon();
            dto.color = c.getColor();
            dto.isDefault = Boolean.TRUE.equals(c.getIsDefault());
            dto.createdAt = c.getCreatedAt();
            return dto;
        }

        public Long getId() { return id; }
        public String getName() { return name; }
        public String getIcon() { return icon; }
        public String getColor() { return color; }
        public boolean isDefault() { return isDefault; }
        public LocalDateTime getCreatedAt() { return createdAt; }
    }
}
