package com.spendwise.service;

import com.lowagie.text.*;
import com.lowagie.text.Font;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.spendwise.dto.AnalyticsDtos.*;
import com.spendwise.dto.ExpenseDtos.ExpenseDto;
import com.spendwise.entity.User;
import com.spendwise.exception.ApiException;
import com.spendwise.repository.UserRepository;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;

@Service
public class ExportService {

    private final ExpenseService expenseService;
    private final AnalyticsService analyticsService;
    private final UserRepository userRepository;

    public ExportService(
        ExpenseService expenseService,
        AnalyticsService analyticsService,
        UserRepository userRepository
    ) {
        this.expenseService = expenseService;
        this.analyticsService = analyticsService;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public byte[] exportExpensesCsv(
        Long userId,
        String search,
        String category,
        String paymentMethod,
        LocalDate startDate,
        LocalDate endDate,
        Integer month,
        Integer year,
        String sort
    ) {
        List<ExpenseDto> expenses = expenseService.getExpenses(
            userId, search, category, paymentMethod, startDate, endDate, month, year, sort, null, null
        ).getExpenses();

        try (ByteArrayOutputStream out = new ByteArrayOutputStream();
             OutputStreamWriter writer = new OutputStreamWriter(out, StandardCharsets.UTF_8);
             CSVPrinter printer = new CSVPrinter(
                 writer,
                 CSVFormat.DEFAULT.builder()
                     .setHeader("Date", "Title", "Category", "Payment Method", "Amount", "Description")
                     .build()
             )) {
            for (ExpenseDto exp : expenses) {
                printer.printRecord(
                    exp.getExpenseDate().toString(),
                    exp.getTitle(),
                    exp.getCategory(),
                    exp.getPaymentMethod(),
                    exp.getAmount(),
                    exp.getDescription() != null ? exp.getDescription() : ""
                );
            }
            printer.flush();
            return out.toByteArray();
        } catch (IOException ex) {
            throw new ApiException("Failed to generate CSV export", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @Transactional(readOnly = true)
    public byte[] exportMonthlyPdf(Long userId, int month, int year) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        MonthlyReportResponse report = analyticsService.getMonthlyReport(userId, month, year);
        String monthTitle = Month.of(month).getDisplayName(TextStyle.FULL, Locale.ENGLISH) + " " + year;
        String currency = user.getCurrency();

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            addBanner(doc, "SpendWise - Monthly Expense Report", monthTitle + "  |  Prepared for " + user.getFullName());

            doc.add(sectionTitle("Summary Metrics"));
            PdfPTable summary = new PdfPTable(2);
            summary.setWidthPercentage(100);
            summary.setSpacingAfter(14);
            addHeaderRow(summary, new Color(79, 70, 229), "Metric", "Value");
            addRow(summary, "Total Monthly Spending", formatMoney(report.getTotalSpending(), currency));
            addRow(summary, "Total Transactions", String.valueOf(report.getTransactionCount()));
            addRow(summary, "Average Daily Spending", formatMoney(report.getAverageDailySpending(), currency));
            addRow(summary, "Highest Spending Day", report.getHighestSpendingDay() != null
                ? report.getHighestSpendingDay().getDate() + " (" + formatMoney(report.getHighestSpendingDay().getTotal(), currency) + ")"
                : "N/A");
            addRow(summary, "Lowest Spending Day", report.getLowestSpendingDay() != null
                ? report.getLowestSpendingDay().getDate() + " (" + formatMoney(report.getLowestSpendingDay().getTotal(), currency) + ")"
                : "N/A");
            addRow(summary, "Most-Used Category", report.getMostUsedCategory() != null
                ? report.getMostUsedCategory().getCategory() + " (" + report.getMostUsedCategory().getCount() + " txns)"
                : "N/A");
            doc.add(summary);

            if (!report.getCategoryBreakdown().isEmpty()) {
                doc.add(sectionTitle("Category Breakdown"));
                PdfPTable cats = new PdfPTable(4);
                cats.setWidthPercentage(100);
                cats.setSpacingAfter(14);
                addHeaderRow(cats, new Color(139, 92, 246), "Category", "Transactions", "Share (%)", "Total Amount");
                for (CategoryStatDto c : report.getCategoryBreakdown()) {
                    addRow(cats, c.getCategory(), String.valueOf(c.getCount()), c.getPercentage() + "%", formatMoney(c.getTotal(), currency));
                }
                doc.add(cats);
            }

            List<ExpenseDto> allExpenses = report.getDateGroups().stream()
                .flatMap(g -> g.getExpenses().stream())
                .toList();
            if (!allExpenses.isEmpty()) {
                doc.add(sectionTitle("Detailed Expense History"));
                PdfPTable expTable = new PdfPTable(5);
                expTable.setWidthPercentage(100);
                addHeaderRow(expTable, new Color(15, 23, 42), "Date", "Title", "Category", "Payment", "Amount");
                for (ExpenseDto e : allExpenses) {
                    addRow(expTable, e.getExpenseDate().toString(), e.getTitle(), e.getCategory(), e.getPaymentMethod(), formatMoney(e.getAmount(), currency));
                }
                doc.add(expTable);
            }

            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new ApiException("Failed to generate Monthly PDF report", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @Transactional(readOnly = true)
    public byte[] exportYearlyPdf(Long userId, int year) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException("User not found", HttpStatus.NOT_FOUND));
        YearlyReportResponse report = analyticsService.getYearlyReport(userId, year);
        String currency = user.getCurrency();

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            addBanner(doc, "SpendWise - Yearly Expense Report", "Year " + year + "  |  Prepared for " + user.getFullName());

            doc.add(sectionTitle("Annual Summary"));
            PdfPTable summary = new PdfPTable(2);
            summary.setWidthPercentage(100);
            summary.setSpacingAfter(14);
            addHeaderRow(summary, new Color(79, 70, 229), "Metric", "Value");
            addRow(summary, "Total Yearly Expenditure", formatMoney(report.getTotalSpending(), currency));
            addRow(summary, "Previous Year Total", formatMoney(report.getPrevYearTotalSpending(), currency));
            addRow(summary, "Total Transactions", String.valueOf(report.getTransactionCount()));
            addRow(summary, "Average Monthly Spending", formatMoney(report.getAverageMonthlySpending(), currency));
            addRow(summary, "Highest Spending Month", report.getHighestSpendingMonth() != null
                ? Month.of(report.getHighestSpendingMonth().getMonth()).getDisplayName(TextStyle.FULL, Locale.ENGLISH)
                    + " (" + formatMoney(report.getHighestSpendingMonth().getTotal(), currency) + ")"
                : "N/A");
            addRow(summary, "Lowest Spending Month", report.getLowestSpendingMonth() != null
                ? Month.of(report.getLowestSpendingMonth().getMonth()).getDisplayName(TextStyle.FULL, Locale.ENGLISH)
                    + " (" + formatMoney(report.getLowestSpendingMonth().getTotal(), currency) + ")"
                : "N/A");
            doc.add(summary);

            doc.add(sectionTitle("Month-wise Breakdown"));
            PdfPTable months = new PdfPTable(4);
            months.setWidthPercentage(100);
            months.setSpacingAfter(14);
            addHeaderRow(months, new Color(139, 92, 246), "Month", "Transactions", year + " Total", (year - 1) + " Total");
            for (MonthlyPointDto m : report.getMonthlyBreakdown()) {
                addRow(
                    months,
                    Month.of(m.getMonth()).getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                    String.valueOf(m.getCount()),
                    formatMoney(m.getTotal(), currency),
                    formatMoney(m.getPrevYearTotal(), currency)
                );
            }
            doc.add(months);

            if (!report.getCategoryAnalysis().isEmpty()) {
                doc.add(sectionTitle("Category-wise Annual Breakdown"));
                PdfPTable cats = new PdfPTable(4);
                cats.setWidthPercentage(100);
                addHeaderRow(cats, new Color(15, 23, 42), "Category", "Transactions", "Share (%)", "Total Spent");
                for (CategoryStatDto c : report.getCategoryAnalysis()) {
                    addRow(cats, c.getCategory(), String.valueOf(c.getCount()), c.getPercentage() + "%", formatMoney(c.getTotal(), currency));
                }
                doc.add(cats);
            }

            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new ApiException("Failed to generate Yearly PDF report", HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    private void addBanner(Document doc, String title, String subtitle) throws DocumentException {
        PdfPTable banner = new PdfPTable(1);
        banner.setWidthPercentage(100);
        banner.setSpacingAfter(16);
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(new Color(79, 70, 229));
        cell.setPadding(14);
        cell.setBorder(Rectangle.NO_BORDER);

        Font titleFont = new Font(Font.HELVETICA, 16, Font.BOLD, Color.WHITE);
        Font subFont = new Font(Font.HELVETICA, 10, Font.NORMAL, new Color(224, 231, 255));
        Paragraph p1 = new Paragraph(title, titleFont);
        Paragraph p2 = new Paragraph(subtitle, subFont);
        p2.setSpacingBefore(4);
        cell.addElement(p1);
        cell.addElement(p2);
        banner.addCell(cell);
        doc.add(banner);
    }

    private Paragraph sectionTitle(String text) {
        Font f = new Font(Font.HELVETICA, 12, Font.BOLD, new Color(15, 23, 42));
        Paragraph p = new Paragraph(text, f);
        p.setSpacingAfter(6);
        return p;
    }

    private void addHeaderRow(PdfPTable table, Color bg, String... headers) {
        Font f = new Font(Font.HELVETICA, 9, Font.BOLD, Color.WHITE);
        for (String h : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(h, f));
            cell.setBackgroundColor(bg);
            cell.setPadding(6);
            table.addCell(cell);
        }
    }

    private void addRow(PdfPTable table, String... values) {
        Font f = new Font(Font.HELVETICA, 8.5f, Font.NORMAL, new Color(15, 23, 42));
        for (String v : values) {
            PdfPCell cell = new PdfPCell(new Phrase(v != null ? v : "", f));
            cell.setPadding(5);
            table.addCell(cell);
        }
    }

    private String formatMoney(BigDecimal amount, String currency) {
        String prefix = "INR".equalsIgnoreCase(currency) ? "Rs. " : currency + " ";
        return prefix + (amount != null ? amount.toPlainString() : "0");
    }
}
