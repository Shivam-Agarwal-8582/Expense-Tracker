package com.spendwise.service;

import com.spendwise.dto.AuthDtos.*;
import com.spendwise.entity.User;
import com.spendwise.exception.ApiException;
import com.spendwise.repository.UserRepository;
import com.spendwise.security.CookieUtil;
import com.spendwise.security.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final CategoryService categoryService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CookieUtil cookieUtil;
    private final boolean devMode;
    private final String clientUrl;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
        UserRepository userRepository,
        CategoryService categoryService,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        CookieUtil cookieUtil,
        @Value("${app.dev-mode:false}") boolean devMode,
        @Value("${app.client-url:http://localhost:5173}") String clientUrl
    ) {
        this.userRepository = userRepository;
        this.categoryService = categoryService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.cookieUtil = cookieUtil;
        this.devMode = devMode;
        this.clientUrl = clientUrl;
    }

    @Transactional
    public UserDto register(RegisterRequest req, HttpServletResponse response) {
        String fullName = req.resolveName();
        if (fullName.length() < 2) {
            throw new ApiException("Full name must be at least 2 characters", HttpStatus.BAD_REQUEST);
        }
        if (!req.getPassword().equals(req.getConfirmPassword())) {
            throw new ApiException("Passwords do not match", HttpStatus.BAD_REQUEST);
        }

        String email = req.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException("An account with this email already exists", HttpStatus.CONFLICT);
        }

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(req.getPassword()));
        user = userRepository.save(user);

        categoryService.seedDefaultCategories(user);

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        cookieUtil.setAuthCookie(response, token);

        return UserDto.from(user);
    }

    @Transactional
    public UserDto login(LoginRequest req, HttpServletResponse response) {
        String email = req.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ApiException("Invalid email or password", HttpStatus.UNAUTHORIZED));

        if (!passwordEncoder.matches(req.getPassword(), user.getPassword())) {
            throw new ApiException("Invalid email or password", HttpStatus.UNAUTHORIZED);
        }

        categoryService.seedDefaultCategories(user);

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        cookieUtil.setAuthCookie(response, token);

        return UserDto.from(user);
    }

    public void logout(HttpServletResponse response) {
        cookieUtil.clearAuthCookie(response);
    }

    @Transactional(readOnly = true)
    public UserDto getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        return UserDto.from(user);
    }

    @Transactional
    public Map<String, Object> forgotPassword(ForgotPasswordRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        Map<String, Object> payload = new LinkedHashMap<>();

        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
            byte[] bytes = new byte[32];
            secureRandom.nextBytes(bytes);
            String rawToken = HexFormat.of().formatHex(bytes);
            String hashedToken = sha256(rawToken);

            user.setResetPasswordToken(hashedToken);
            user.setResetPasswordExpire(LocalDateTime.now().plusMinutes(15));
            userRepository.save(user);

            if (devMode) {
                String resetUrl = clientUrl.replaceAll("/+$", "") + "/reset-password?token=" + rawToken;
                payload.put("resetToken", rawToken);
                payload.put("resetUrl", resetUrl);
            }
        });

        return payload;
    }

    @Transactional
    public UserDto resetPassword(ResetPasswordRequest req, HttpServletResponse response) {
        if (!req.getPassword().equals(req.getConfirmPassword())) {
            throw new ApiException("Passwords do not match", HttpStatus.BAD_REQUEST);
        }

        String hashed = sha256(req.getToken().trim());
        User user = userRepository
            .findByResetPasswordTokenAndResetPasswordExpireAfter(hashed, LocalDateTime.now())
            .orElseThrow(() -> new ApiException("Password reset token is invalid or has expired", HttpStatus.BAD_REQUEST));

        user.setPassword(passwordEncoder.encode(req.getPassword()));
        user.setResetPasswordToken(null);
        user.setResetPasswordExpire(null);
        userRepository.save(user);

        String jwt = jwtService.generateToken(user.getId(), user.getEmail());
        cookieUtil.setAuthCookie(response, jwt);

        return UserDto.from(user);
    }

    @Transactional
    public UserDto updateProfile(Long userId, UpdateProfileRequest req) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        String nextName = req.resolveName();
        if (nextName != null) {
            user.setFullName(nextName);
        }

        if (req.getEmail() != null && !req.getEmail().isBlank()) {
            String normalized = req.getEmail().trim().toLowerCase();
            if (!normalized.equals(user.getEmail())) {
                if (userRepository.existsByEmailIgnoreCase(normalized)) {
                    throw new ApiException("Email is already in use by another account", HttpStatus.CONFLICT);
                }
                user.setEmail(normalized);
            }
        }

        if (req.getCurrency() != null && !req.getCurrency().isBlank()) {
            user.setCurrency(req.getCurrency().trim());
        }

        if (req.getTheme() != null && !req.getTheme().isBlank()) {
            user.setTheme(req.getTheme().trim());
        }

        return UserDto.from(userRepository.save(user));
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        if (!req.getNewPassword().equals(req.getConfirmNewPassword())) {
            throw new ApiException("New passwords do not match", HttpStatus.BAD_REQUEST);
        }

        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));

        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPassword())) {
            throw new ApiException("Current password is incorrect", HttpStatus.UNAUTHORIZED);
        }

        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    private String sha256(String input) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
