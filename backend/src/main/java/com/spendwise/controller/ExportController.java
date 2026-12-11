package com.spendwise.controller;

import com.spendwise.security.UserPrincipal;
import com.spendwise.service.ExportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/exports")
public class ExportController {

    private final ExportService exportService;

    public ExportController(ExportService exportService) {
        this.exportService = exportService;
    }

    @GetMapping("/expenses/csv")
    public ResponseEntity<byte[]> exportCsv(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) String search,
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String paymentMethod,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) Integer year,
        @RequestParam(defaultValue = "newest") String sort
    ) {
        byte[] csvBytes = exportService.exportExpensesCsv(
            principal.getId(), search, category, paymentMethod, startDate, endDate, month, year, sort
        );
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"expenses.csv\"")
            .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
            .body(csvBytes);
    }

    @GetMapping("/monthly/pdf")
    public ResponseEntity<byte[]> exportMonthlyPdf(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) Integer month,
        @RequestParam(required = false) Integer year
    ) {
        LocalDate now = LocalDate.now();
        int m = month != null ? month : now.getMonthValue();
        int y = year != null ? year : now.getYear();
        byte[] pdfBytes = exportService.exportMonthlyPdf(principal.getId(), m, y);
        String filename = String.format("monthly-expense-report-%d-%02d.pdf", y, m);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdfBytes);
    }

    @GetMapping("/yearly/pdf")
    public ResponseEntity<byte[]> exportYearlyPdf(
        @AuthenticationPrincipal UserPrincipal principal,
        @RequestParam(required = false) Integer year
    ) {
        int y = year != null ? year : LocalDate.now().getYear();
        byte[] pdfBytes = exportService.exportYearlyPdf(principal.getId(), y);
        String filename = String.format("yearly-expense-report-%d.pdf", y);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdfBytes);
    }
}
