package com.yourname.customermemo.service;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.telecom.Call;
import android.telecom.CallScreeningService;
import androidx.annotation.NonNull;
import androidx.annotation.RequiresApi;
import com.yourname.customermemo.util.AppLogger;

@RequiresApi(api = Build.VERSION_CODES.N)
public class IncomingCallScreeningService extends CallScreeningService {

    private static final String TAG = "CallScreening";

    @Override
    public void onScreenCall(@NonNull Call.Details callDetails) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            String incomingNumber = getIncomingPhoneNumber(callDetails);

            AppLogger.logCall(incomingNumber != null ? incomingNumber : "Unknown",
                             null);
            AppLogger.i(TAG, "📞 Screening call - Details: " + callDetails.toString());

            // CRITICAL: Must call respondToCall() quickly to avoid blocking
            CallResponse.Builder responseBuilder = new CallResponse.Builder();
            responseBuilder.setDisallowCall(false);      // Don't block call
            responseBuilder.setRejectCall(false);         // Don't reject call
            responseBuilder.setSkipCallLog(false);        // Log call normally
            responseBuilder.setSkipNotification(false);   // Show notification normally

            respondToCall(callDetails, responseBuilder.build());
            AppLogger.d(TAG, "✓ respondToCall() executed");

            // Trigger overlay asynchronously (don't block respondToCall)
            if (incomingNumber != null && !incomingNumber.isEmpty()) {
                triggerOverlay(incomingNumber);
            } else {
                AppLogger.w(TAG, "No phone number available, skipping overlay");
            }
        } else {
            AppLogger.w(TAG, "CallScreeningService requires Android Q+");
        }
    }

    /**
     * Extract phone number from call details
     */
    @RequiresApi(api = Build.VERSION_CODES.Q)
    private String getIncomingPhoneNumber(Call.Details callDetails) {
        try {
            Uri handle = callDetails.getHandle();
            if (handle != null) {
                String scheme = handle.getScheme();
                AppLogger.d(TAG, "Call handle scheme: " + scheme + ", URI: " + handle.toString());

                if ("tel".equals(scheme)) {
                    String number = handle.getSchemeSpecificPart();
                    AppLogger.i(TAG, "✓ Extracted phone number: " + number);
                    return number;
                } else {
                    AppLogger.w(TAG, "Non-tel scheme: " + scheme);
                }
            } else {
                AppLogger.w(TAG, "Call handle is null");
            }
        } catch (Exception e) {
            AppLogger.e(TAG, "Error extracting phone number", e);
        }
        return null;
    }

    /**
     * Trigger overlay display via service
     */
    private void triggerOverlay(String phoneNumber) {
        try {
            Intent intent = new Intent(this, OverlayWindowManager.class);
            intent.setAction(OverlayWindowManager.ACTION_SHOW_OVERLAY);
            intent.putExtra(OverlayWindowManager.EXTRA_PHONE_NUMBER, phoneNumber);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AppLogger.d(TAG, "Starting OverlayWindowManager as foreground service");
                startForegroundService(intent);
            } else {
                AppLogger.d(TAG, "Starting OverlayWindowManager as service");
                startService(intent);
            }

            AppLogger.logOverlay("Triggered", "Phone: " + phoneNumber);
        } catch (Exception e) {
            AppLogger.e(TAG, "Failed to trigger overlay", e);
        }
    }
}
