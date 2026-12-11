package com.spendwise.controller;

import com.spendwise.dto.ApiResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
public class HealthController {

    @GetMapping("/")
    public ApiResponse<Map<String, Object>> root() {
        return ApiResponse.ok(
            "SpendWise Spring Boot API is running",
            Map.of("health", "/api/health")
        );
    }

    @GetMapping("/api/health")
    public ApiResponse<Map<String, Object>> health() {
        return ApiResponse.ok(
            "OK",
            Map.of("status", "ok", "timestamp", Instant.now().toString())
        );
    }
}
