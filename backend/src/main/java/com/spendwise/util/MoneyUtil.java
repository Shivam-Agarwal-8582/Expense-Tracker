package com.spendwise.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class MoneyUtil {

    private MoneyUtil() {}

    public static BigDecimal scale2(BigDecimal value) {
        return value == null
            ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
            : value.setScale(2, RoundingMode.HALF_UP);
    }

    public static double percentage(BigDecimal part, BigDecimal total) {
        if (total != null && total.compareTo(BigDecimal.ZERO) > 0) {
            return scale2(part).multiply(BigDecimal.valueOf(100))
                .divide(total, 1, RoundingMode.HALF_UP)
                .doubleValue();
        }
        return part != null && part.compareTo(BigDecimal.ZERO) > 0 ? 100.0 : 0.0;
    }
}
