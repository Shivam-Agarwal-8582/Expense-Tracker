package com.spendwise.dto;

import com.spendwise.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public class AuthDtos {

    public static class RegisterRequest {
        @Size(min = 2, max = 80, message = "Name must be between 2 and 80 characters")
        private String fullName;

        @Size(min = 2, max = 80, message = "Name must be between 2 and 80 characters")
        private String name;

        @NotBlank(message = "Email is required")
        @Email(message = "Please provide a valid email address")
        private String email;

        @NotBlank(message = "Password is required")
        @Size(min = 6, message = "Password must be at least 6 characters long")
        private String password;

        @NotBlank(message = "Confirm password is required")
        private String confirmPassword;

        public String resolveName() {
            if (fullName != null && !fullName.isBlank()) return fullName.trim();
            if (name != null && !name.isBlank()) return name.trim();
            return "";
        }

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getConfirmPassword() { return confirmPassword; }
        public void setConfirmPassword(String confirmPassword) { this.confirmPassword = confirmPassword; }
    }

    public static class LoginRequest {
        @NotBlank(message = "Email is required")
        @Email(message = "Please provide a valid email address")
        private String email;

        @NotBlank(message = "Password is required")
        private String password;

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
    }

    public static class ForgotPasswordRequest {
        @NotBlank(message = "Please provide your email address")
        @Email(message = "Please provide a valid email address")
        private String email;

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
    }

    public static class ResetPasswordRequest {
        @NotBlank(message = "Reset token is required")
        private String token;

        @NotBlank(message = "New password is required")
        @Size(min = 6, message = "Password must be at least 6 characters long")
        private String password;

        @NotBlank(message = "Confirm password is required")
        private String confirmPassword;

        public String getToken() { return token; }
        public void setToken(String token) { this.token = token; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getConfirmPassword() { return confirmPassword; }
        public void setConfirmPassword(String confirmPassword) { this.confirmPassword = confirmPassword; }
    }

    public static class UpdateProfileRequest {
        @Size(min = 2, max = 80, message = "Name must be between 2 and 80 characters")
        private String fullName;

        @Size(min = 2, max = 80, message = "Name must be between 2 and 80 characters")
        private String name;

        @Email(message = "Please provide a valid email address")
        private String email;

        @Pattern(regexp = "INR|USD|EUR|GBP|JPY|AUD|CAD", message = "Unsupported currency")
        private String currency;

        @Pattern(regexp = "light|dark", message = "Theme must be light or dark")
        private String theme;

        public String resolveName() {
            if (fullName != null && !fullName.isBlank()) return fullName.trim();
            if (name != null && !name.isBlank()) return name.trim();
            return null;
        }

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getCurrency() { return currency; }
        public void setCurrency(String currency) { this.currency = currency; }
        public String getTheme() { return theme; }
        public void setTheme(String theme) { this.theme = theme; }
    }

    public static class ChangePasswordRequest {
        @NotBlank(message = "Current password is required")
        private String currentPassword;

        @NotBlank(message = "New password is required")
        @Size(min = 6, message = "New password must be at least 6 characters long")
        private String newPassword;

        @NotBlank(message = "Confirm new password is required")
        private String confirmNewPassword;

        public String getCurrentPassword() { return currentPassword; }
        public void setCurrentPassword(String currentPassword) { this.currentPassword = currentPassword; }
        public String getNewPassword() { return newPassword; }
        public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
        public String getConfirmNewPassword() { return confirmNewPassword; }
        public void setConfirmNewPassword(String confirmNewPassword) { this.confirmNewPassword = confirmNewPassword; }
    }

    public static class UserDto {
        private Long id;
        private String fullName;
        private String name;
        private String email;
        private String currency;
        private String theme;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        public static UserDto from(User user) {
            UserDto dto = new UserDto();
            dto.id = user.getId();
            dto.fullName = user.getFullName();
            dto.name = user.getFullName();
            dto.email = user.getEmail();
            dto.currency = user.getCurrency();
            dto.theme = user.getTheme();
            dto.createdAt = user.getCreatedAt();
            dto.updatedAt = user.getUpdatedAt();
            return dto;
        }

        public Long getId() { return id; }
        public String getFullName() { return fullName; }
        public String getName() { return name; }
        public String getEmail() { return email; }
        public String getCurrency() { return currency; }
        public String getTheme() { return theme; }
        public LocalDateTime getCreatedAt() { return createdAt; }
        public LocalDateTime getUpdatedAt() { return updatedAt; }
    }
}
