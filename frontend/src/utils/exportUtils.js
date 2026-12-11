import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MONTH_NAMES } from './constants';
import { getCurrencyMeta } from './formatCurrency';
import { formatLongDate, toDateInputValue } from './formatDate';
import { hapticNotification, isNativePlatform } from './nativeBridge';

const formatPdfMoney = (amount, currencyCode = 'INR') => {
  const meta = getCurrencyMeta(currencyCode);
  const formatted = Number(amount || 0).toLocaleString(meta.locale, {
    minimumFractionDigits: Number(amount) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const prefix = currencyCode === 'INR' ? 'Rs. ' : `${meta.code} `;
  return `${prefix}${formatted}`;
};

const escapeCsvCell = (value) => {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const shareNativeFile = async (filename, data, encoding) => {
  const result = await Filesystem.writeFile({
    path: filename,
    data,
    directory: Directory.Cache,
    ...(encoding && { encoding }),
  });
  await Share.share({
    title: filename,
    text: `SpendWise Export: ${filename}`,
    url: result.uri,
    dialogTitle: `Save or Share ${filename}`,
  });
  hapticNotification('success');
};

export const exportExpensesToCSV = async (expenses, filename = 'expenses.csv') => {
  const headers = ['Date', 'Title', 'Category', 'Payment Method', 'Amount', 'Description'];
  const rows = expenses.map((exp) => [
    toDateInputValue(exp.date),
    exp.title,
    exp.category,
    exp.paymentMethod,
    exp.amount,
    exp.description || '',
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');

  if (isNativePlatform()) {
    await shareNativeFile(filename, csvContent, Encoding.UTF8);
    return;
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const savePdfDocument = async (doc, filename) => {
  if (isNativePlatform()) {
    const dataUri = doc.output('datauristring');
    const base64 = dataUri.split(',')[1];
    await shareNativeFile(filename, base64);
    return;
  }
  doc.save(filename);
};

export const exportMonthlyReportPDF = async (report, currencyCode = 'INR', userName = 'User') => {
  const doc = new jsPDF();
  const monthTitle = `${MONTH_NAMES[report.month - 1]} ${report.year}`;

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('SpendWise - Monthly Expense Report', 14, 15);
  doc.setFontSize(11);
  doc.text(`${monthTitle}  |  Prepared for ${userName}`, 14, 24);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text('Summary Metrics', 14, 46);

  const summaryRows = [
    ['Total Monthly Spending', formatPdfMoney(report.totalSpending, currencyCode)],
    ['Total Transactions', String(report.transactionCount)],
    ['Average Daily Spending', formatPdfMoney(report.averageDailySpending, currencyCode)],
    [
      'Highest Spending Day',
      report.highestSpendingDay
        ? `${formatLongDate(report.highestSpendingDay.date)} (${formatPdfMoney(report.highestSpendingDay.total, currencyCode)})`
        : 'N/A',
    ],
    [
      'Lowest Spending Day',
      report.lowestSpendingDay
        ? `${formatLongDate(report.lowestSpendingDay.date)} (${formatPdfMoney(report.lowestSpendingDay.total, currencyCode)})`
        : 'N/A',
    ],
    [
      'Most-Used Category',
      report.mostUsedCategory
        ? `${report.mostUsedCategory.category} (${report.mostUsedCategory.count} txns)`
        : 'N/A',
    ],
  ];

  autoTable(doc, {
    startY: 50,
    head: [['Metric', 'Value']],
    body: summaryRows,
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229] },
    styles: { fontSize: 9.5 },
  });

  let nextY = doc.lastAutoTable.finalY + 10;

  if (report.categoryBreakdown?.length) {
    doc.setFontSize(12);
    doc.text('Category Breakdown', 14, nextY);
    autoTable(doc, {
      startY: nextY + 4,
      head: [['Category', 'Transactions', 'Share (%)', 'Total Amount']],
      body: report.categoryBreakdown.map((c) => [
        c.category,
        String(c.count),
        `${c.percentage}%`,
        formatPdfMoney(c.total, currencyCode),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [139, 92, 246] },
      styles: { fontSize: 9 },
    });
    nextY = doc.lastAutoTable.finalY + 10;
  }

  const allExpenses = (report.dateGroups || []).flatMap((g) => g.expenses || []);
  if (allExpenses.length) {
    if (nextY > 240) {
      doc.addPage();
      nextY = 18;
    }
    doc.setFontSize(12);
    doc.text('Detailed Expense History', 14, nextY);
    autoTable(doc, {
      startY: nextY + 4,
      head: [['Date', 'Title', 'Category', 'Payment', 'Amount']],
      body: allExpenses.map((e) => [
        toDateInputValue(e.date),
        e.title,
        e.category,
        e.paymentMethod,
        formatPdfMoney(e.amount, currencyCode),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42] },
      styles: { fontSize: 8.5 },
    });
  }

  await savePdfDocument(
    doc,
    `monthly-expense-report-${report.year}-${String(report.month).padStart(2, '0')}.pdf`
  );
};

export const exportYearlyReportPDF = async (report, currencyCode = 'INR', userName = 'User') => {
  const doc = new jsPDF();

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('SpendWise - Yearly Expense Report', 14, 15);
  doc.setFontSize(11);
  doc.text(`Year ${report.year}  |  Prepared for ${userName}`, 14, 24);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text('Annual Summary', 14, 46);

  autoTable(doc, {
    startY: 50,
    head: [['Metric', 'Value']],
    body: [
      ['Total Yearly Expenditure', formatPdfMoney(report.totalSpending, currencyCode)],
      ['Previous Year Total', formatPdfMoney(report.prevYearTotalSpending, currencyCode)],
      ['Total Transactions', String(report.transactionCount)],
      ['Average Monthly Spending', formatPdfMoney(report.averageMonthlySpending, currencyCode)],
      [
        'Highest Spending Month',
        report.highestSpendingMonth
          ? `${MONTH_NAMES[report.highestSpendingMonth.month - 1]} (${formatPdfMoney(report.highestSpendingMonth.total, currencyCode)})`
          : 'N/A',
      ],
      [
        'Lowest Spending Month',
        report.lowestSpendingMonth
          ? `${MONTH_NAMES[report.lowestSpendingMonth.month - 1]} (${formatPdfMoney(report.lowestSpendingMonth.total, currencyCode)})`
          : 'N/A',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [79, 70, 229] },
    styles: { fontSize: 9.5 },
  });

  let nextY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.text('Month-wise Breakdown', 14, nextY);

  autoTable(doc, {
    startY: nextY + 4,
    head: [['Month', 'Transactions', `${report.year} Total`, `${report.year - 1} Total`]],
    body: (report.monthlyBreakdown || []).map((m) => [
      MONTH_NAMES[m.month - 1],
      String(m.count),
      formatPdfMoney(m.total, currencyCode),
      formatPdfMoney(m.prevYearTotal, currencyCode),
    ]),
    theme: 'striped',
    headStyles: { fillColor: [139, 92, 246] },
    styles: { fontSize: 9 },
  });

  nextY = doc.lastAutoTable.finalY + 10;
  if (report.categoryAnalysis?.length) {
    if (nextY > 235) {
      doc.addPage();
      nextY = 18;
    }
    doc.setFontSize(12);
    doc.text('Category-wise Annual Breakdown', 14, nextY);
    autoTable(doc, {
      startY: nextY + 4,
      head: [['Category', 'Transactions', 'Share (%)', 'Total Spent']],
      body: report.categoryAnalysis.map((c) => [
        c.category,
        String(c.count),
        `${c.percentage}%`,
        formatPdfMoney(c.total, currencyCode),
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42] },
      styles: { fontSize: 9 },
    });
  }

  await savePdfDocument(doc, `yearly-expense-report-${report.year}.pdf`);
};
