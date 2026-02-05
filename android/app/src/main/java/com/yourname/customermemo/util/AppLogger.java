package com.yourname.customermemo.util;

import android.util.Log;

/**
 * Centralized logging utility for the Customer Memo app
 * All logs are tagged with "CustomerMemo:[Component]" for easy filtering
 */
public class AppLogger {

    private static final String APP_TAG = "CustomerMemo";

    public static void d(String component, String message) {
        Log.d(APP_TAG + ":" + component, message);
    }

    public static void i(String component, String message) {
        Log.i(APP_TAG + ":" + component, message);
    }

    public static void w(String component, String message) {
        Log.w(APP_TAG + ":" + component, message);
    }

    public static void e(String component, String message) {
        Log.e(APP_TAG + ":" + component, message);
    }

    public static void e(String component, String message, Throwable throwable) {
        Log.e(APP_TAG + ":" + component, message, throwable);
    }

    /**
     * Log incoming call event
     */
    public static void logCall(String phoneNumber, String contactName) {
        i("CallEvent", "📞 Incoming call from: " + phoneNumber +
                       (contactName != null ? " (" + contactName + ")" : " (Unknown)"));
    }

    /**
     * Log overlay display event
     */
    public static void logOverlay(String action, String details) {
        i("Overlay", "🔲 " + action + ": " + details);
    }

    /**
     * Log sync event
     */
    public static void logSync(String message) {
        i("Sync", "🔄 " + message);
    }

    /**
     * Log permission event
     */
    public static void logPermission(String permission, boolean granted) {
        i("Permission", "🔐 " + permission + ": " + (granted ? "✓ Granted" : "✗ Denied"));
    }
}
