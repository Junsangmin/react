package com.yourname.customermemo.database;

import android.util.Log;

public class PhoneNumberUtils {

    private static final String TAG = "PhoneNumberUtils";

    /**
     * Normalize phone to digits only (matches IndexedDB logic)
     * Example: "+82-10-1234-5678" -> "821012345678"
     * Example: "010-1234-5678" -> "01012345678"
     */
    public static String normalizePhone(String input) {
        if (input == null) return "";
        String normalized = input.replaceAll("\\D", "");
        Log.d(TAG, "Normalized: " + input + " -> " + normalized);
        return normalized;
    }

    /**
     * Generate phone variations for Korean numbers to handle different formats:
     * - Original: 01012345678
     * - With country code: 821012345678
     * - Without leading 0: 1012345678
     *
     * This allows matching calls from:
     * - Local calls (010-1234-5678)
     * - International calls (+82 10-1234-5678)
     * - Various carrier formats
     */
    public static String[] getPhoneVariations(String normalized) {
        if (normalized == null || normalized.isEmpty()) {
            return new String[]{"", "", ""};
        }

        String variant1 = normalized;
        String variant2 = normalized;

        // Handle +82 prefix (Korean country code)
        if (normalized.startsWith("82") && normalized.length() >= 11) {
            // 821012345678 -> 01012345678
            variant1 = "0" + normalized.substring(2);
            // 821012345678 -> 1012345678
            variant2 = normalized.substring(2);
            Log.d(TAG, "Country code detected: " + normalized +
                      " -> variants: " + variant1 + ", " + variant2);
        } else if (normalized.startsWith("0") && normalized.length() >= 10) {
            // 01012345678 -> 821012345678
            variant1 = "82" + normalized.substring(1);
            // 01012345678 -> 1012345678
            variant2 = normalized.substring(1);
            Log.d(TAG, "Local format detected: " + normalized +
                      " -> variants: " + variant1 + ", " + variant2);
        } else if (!normalized.startsWith("0") && !normalized.startsWith("82") && normalized.length() >= 9) {
            // 1012345678 -> 01012345678
            variant1 = "0" + normalized;
            // 1012345678 -> 821012345678
            variant2 = "82" + normalized;
            Log.d(TAG, "Short format detected: " + normalized +
                      " -> variants: " + variant1 + ", " + variant2);
        }

        return new String[]{normalized, variant1, variant2};
    }
}
