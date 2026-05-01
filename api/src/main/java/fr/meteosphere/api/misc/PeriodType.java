package fr.meteosphere.api.misc;

import java.util.Locale;

public enum PeriodType {
    MONTHLY("monthly"),
    DAILY("daily");

    public final String value;

    PeriodType(String value) {
        this.value = value;
    }

    public static PeriodType from(String rawValue) {
        if (rawValue == null || rawValue.isBlank()) {
            throw new IllegalArgumentException("Le type d'export est obligatoire (monthly ou daily).");
        }

        String normalized = rawValue.trim().toLowerCase(Locale.ROOT);
        for (PeriodType type : values()) {
            if (type.value.equals(normalized)) {
                return type;
            }
        }

        throw new IllegalArgumentException("Type d'export invalide. Valeurs autorisées : monthly, daily.");
    }
}