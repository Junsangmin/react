package com.yourname.customermemo.plugin;

import android.Manifest;
import android.app.role.RoleManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.yourname.customermemo.util.AppLogger;
import com.yourname.customermemo.util.PermissionChecker;

@CapacitorPlugin(
    name = "PermissionsPlugin",
    permissions = {
        @Permission(strings = { Manifest.permission.READ_CONTACTS }, alias = "contacts")
    }
)
public class PermissionsPlugin extends Plugin {

    private static final String TAG = "PermissionsPlugin";

    @Override
    public void load() {
        AppLogger.i(TAG, "PermissionsPlugin loaded");
    }

    /**
     * Request READ_CONTACTS permission
     */
    @PluginMethod
    public void requestContactsPermission(PluginCall call) {
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_CONTACTS)
                == PackageManager.PERMISSION_GRANTED) {
            AppLogger.i(TAG, "READ_CONTACTS permission already granted");
            call.resolve();
            return;
        }

        AppLogger.i(TAG, "Requesting READ_CONTACTS permission - showing system dialog");
        requestPermissionForAlias("contacts", call, "contactsPermCallback");
    }

    @PluginMethod
    public void contactsPermCallback(PluginCall call) {
        boolean granted = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.READ_CONTACTS)
                == PackageManager.PERMISSION_GRANTED;
        if (granted) {
            AppLogger.i(TAG, "READ_CONTACTS permission granted by user");
            call.resolve();
        } else {
            AppLogger.e(TAG, "READ_CONTACTS permission denied by user");
            call.reject("READ_CONTACTS permission denied");
        }
    }

    /**
     * Request SYSTEM_ALERT_WINDOW permission
     * Opens system settings page (user must manually grant)
     */
    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (PermissionChecker.hasOverlayPermission(getContext())) {
                AppLogger.i(TAG, "Overlay permission already granted");
                call.resolve();
                return;
            }

            try {
                Intent intent = new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                AppLogger.i(TAG, "Opening overlay permission settings");
                getActivity().startActivity(intent);

                // Note: Cannot detect result automatically, user must check manually
                // Resolve immediately to let UI proceed
                call.resolve();
            } catch (Exception e) {
                AppLogger.e(TAG, "Failed to open overlay permission settings", e);
                call.reject("Failed to open overlay permission settings", e);
            }
        } else {
            AppLogger.i(TAG, "Overlay permission not needed on Android < M");
            call.resolve();
        }
    }

    /**
     * Request ROLE_CALL_SCREENING role
     * Shows system dialog
     */
    @PluginMethod
    public void requestCallScreeningRole(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            RoleManager roleManager = getContext().getSystemService(RoleManager.class);
            if (roleManager != null && !roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING)) {
                try {
                    Intent intent = roleManager.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING);
                    AppLogger.i(TAG, "Requesting call screening role");
                    getActivity().startActivity(intent);

                    // Resolve immediately, user must check manually
                    call.resolve();
                } catch (Exception e) {
                    AppLogger.e(TAG, "Failed to request call screening role", e);
                    call.reject("Failed to request call screening role", e);
                }
            } else {
                AppLogger.i(TAG, "Call screening role already granted");
                call.resolve();
            }
        } else {
            AppLogger.e(TAG, "Call screening requires Android 10+");
            call.reject("Call screening requires Android 10+");
        }
    }

    /**
     * Request battery optimization exemption
     * Opens system settings page
     */
    @PluginMethod
    public void requestBatteryOptimization(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (PermissionChecker.isBatteryOptimizationDisabled(getContext())) {
                AppLogger.i(TAG, "Battery optimization already disabled");
                call.resolve();
                return;
            }

            try {
                Intent intent = new Intent(
                    Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                AppLogger.i(TAG, "Opening battery optimization settings");
                getActivity().startActivity(intent);

                // Resolve immediately
                call.resolve();
            } catch (Exception e) {
                AppLogger.e(TAG, "Failed to open battery optimization settings", e);
                call.reject("Failed to open battery optimization settings", e);
            }
        } else {
            AppLogger.i(TAG, "Battery optimization not available on Android < M");
            call.resolve();
        }
    }

    /**
     * Check all permission statuses
     */
    @PluginMethod
    public void checkPermissions(PluginCall call) {
        boolean hasContacts = ContextCompat.checkSelfPermission(getContext(),
            Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED;

        JSObject result = new JSObject();
        result.put("contacts", hasContacts);
        result.put("overlay", PermissionChecker.hasOverlayPermission(getContext()));
        result.put("callScreening", PermissionChecker.hasCallScreeningRole(getContext()));
        result.put("batteryOptimization", PermissionChecker.isBatteryOptimizationDisabled(getContext()));
        result.put("allGranted", hasContacts && PermissionChecker.allPermissionsGranted(getContext()));

        AppLogger.d(TAG, "Permission check: " + result.toString());
        call.resolve(result);
    }
}
