package com.spendwise.controller;

import com.spendwise.dto.ApiResponse;
import com.spendwise.dto.AuthDtos.*;
import com.spendwise.security.UserPrincipal;
import com.spendwise.service.AuthService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/csrf")
    public ApiResponse<Map<String, String>> csrf(CsrfToken csrfToken) {
        return ApiResponse.ok("CSRF token initialized", Map.of("token", csrfToken.getToken()));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<Map<String, Object>>> register(
        @Valid @RequestBody RegisterRequest request,
        HttpServletResponse response
    ) {
        UserDto user = authService.register(request, response);
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Account created successfully", Map.of("user", user)));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<Map<String, Object>>> login(
        @Valid @RequestBody LoginRequest request,
        HttpServletResponse response
    ) {
        UserDto user = authService.login(request, response);
        return ResponseEntity.ok(
            ApiResponse.ok("Logged in successfully", Map.of("user", user))
        );
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletResponse response) {
        authService.logout(response);
        return ApiResponse.ok("Logged out successfully", null);
    }

    @GetMapping("/me")
    public ApiResponse<Map<String, Object>> me(@AuthenticationPrincipal UserPrincipal principal) {
        UserDto user = authService.getCurrentUser(principal.getId());
        return ApiResponse.ok("Authenticated user", Map.of("user", user));
    }

    @PostMapping("/forgot-password")
    public ApiResponse<Map<String, Object>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        Map<String, Object> data = authService.forgotPassword(request);
        return ApiResponse.ok("Password reset instructions have been generated.", data);
    }

    @PostMapping("/reset-password")
    public ApiResponse<Map<String, Object>> resetPassword(
        @Valid @RequestBody ResetPasswordRequest request,
        HttpServletResponse response
    ) {
        UserDto user = authService.resetPassword(request, response);
        return ApiResponse.ok("Password reset successful", Map.of("user", user));
    }

    @PutMapping("/profile")
    public ApiResponse<Map<String, Object>> updateProfile(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody UpdateProfileRequest request
    ) {
        UserDto user = authService.updateProfile(principal.getId(), request);
        return ApiResponse.ok("Profile updated successfully", Map.of("user", user));
    }

    @PutMapping("/change-password")
    public ApiResponse<Void> changePassword(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody ChangePasswordRequest request
    ) {
        authService.changePassword(principal.getId(), request);
        return ApiResponse.ok("Password updated successfully", null);
    }
}
