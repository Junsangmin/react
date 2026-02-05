package com.yourname.customermemo.util;

import android.Manifest;
import android.app.role.RoleManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.ContextCompat;

public class PermissionChecker {

    private static final String TAG = "PermissionChecker";

    /**
     * Check if READ_CONTACTS permission is granted
     * (Not actually needed for our implementation, but kept for future use)
     */
    public static boolean hasReadContacts(Context context) {
        boolean granted = ContextCompat.checkSelfPermission(context,
            Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED;
        AppLogger.logPermission("READ_CONTACTS", granted);
        return granted;
    }

    /**
     * Check if SYSTEM_ALERT_WINDOW permission is granted
     * Required for showing overlay on top of phone app
     */
    public static boolean hasOverlayPermission(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            boolean granted = Settings.canDrawOverlays(context);
            AppLogger.logPermission("SYSTEM_ALERT_WINDOW", granted);
            return granted;
        }
        return true; // Pre-Marshmallow doesn't need this
    }

    /**
     * Check if CallScreening role is granted
     * Required for CallScreeningService to receive incoming call events
     */
    public static boolean hasCallScreeningRole(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            RoleManager roleManager = context.getSystemService(RoleManager.class);
            boolean granted = roleManager != null &&
                   roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING);
            AppLogger.logPermission("ROLE_CALL_SCREENING", granted);
            return granted;
        }
        AppLogger.w(TAG, "Call screening requires Android 10+");
        return false; // Can't use on older versions
    }

    /**
     * Check if all required permissions are granted
     */
    public static boolean allPermissionsGranted(Context context) {
        boolean overlay = hasOverlayPermission(context);
        boolean callScreening = hasCallScreeningRole(context);
        boolean all = overlay && callScreening;

        AppLogger.i(TAG, "All permissions granted: " + all +
                         " (Overlay: " + overlay + ", CallScreening: " + callScreening + ")");
        return all;
    }

    /**
     * Check if battery optimization is disabled for this app
     * Not required but recommended for stable background operation
     */
    public static boolean isBatteryOptimizationDisabled(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            android.os.PowerManager pm = (android.os.PowerManager)
                context.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                boolean ignored = pm.isIgnoringBatteryOptimizations(context.getPackageName());
                AppLogger.logPermission("BATTERY_OPTIMIZATION_DISABLED", ignored);
                return ignored;
            }
        }
        return true;
    }
}
