package com.yourname.customermemo.service;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;
import android.widget.TextView;
import androidx.annotation.Nullable;
import com.yourname.customermemo.R;
import com.yourname.customermemo.database.ContactEntity;
import com.yourname.customermemo.database.ContactRepository;
import com.yourname.customermemo.util.AppLogger;

public class OverlayWindowManager extends Service {

    private static final String TAG = "OverlayWindow";
    private static final int NOTIFICATION_ID = 2001;
    private static final String CHANNEL_ID = "overlay_service_channel";
    private static final int AUTO_DISMISS_MS = 15000; // 15 seconds

    public static final String ACTION_SHOW_OVERLAY = "com.yourname.customermemo.SHOW_OVERLAY";
    public static final String ACTION_DISMISS_OVERLAY = "com.yourname.customermemo.DISMISS_OVERLAY";
    public static final String EXTRA_PHONE_NUMBER = "phone_number";

    private WindowManager windowManager;
    private View overlayView;
    private ContactRepository contactRepository;
    private boolean isOverlayShowing = false;
    private WindowManager.LayoutParams layoutParams;
    private Handler handler;

    @Override
    public void onCreate() {
        super.onCreate();
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        contactRepository = new ContactRepository(this);
        handler = new Handler(Looper.getMainLooper());
        AppLogger.i(TAG, "OverlayWindowManager created");
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            AppLogger.w(TAG, "Intent is null, stopping service");
            stopSelf();
            return START_NOT_STICKY;
        }

        String action = intent.getAction();
        AppLogger.d(TAG, "onStartCommand - Action: " + action);

        if (ACTION_SHOW_OVERLAY.equals(action)) {
            String phoneNumber = intent.getStringExtra(EXTRA_PHONE_NUMBER);
            AppLogger.logOverlay("Show requested", "Phone: " + phoneNumber);

            // Start as foreground service (required Android 8+)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForeground(NOTIFICATION_ID, createNotification());
                AppLogger.d(TAG, "Running as foreground service");
            }

            showOverlay(phoneNumber);

            // Auto-dismiss after timeout
            handler.postDelayed(() -> {
                AppLogger.d(TAG, "Auto-dismiss timeout reached");
                dismissOverlay();
                stopSelf();
            }, AUTO_DISMISS_MS);

        } else if (ACTION_DISMISS_OVERLAY.equals(action)) {
            dismissOverlay();
            stopSelf();
        }

        return START_NOT_STICKY;
    }

    /**
     * Show overlay window with customer info
     */
    private void showOverlay(String phoneNumber) {
        // Check permission first
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            if (!Settings.canDrawOverlays(this)) {
                AppLogger.e(TAG, "✗ SYSTEM_ALERT_WINDOW permission not granted!");
                stopSelf();
                return;
            }
        }

        if (isOverlayShowing) {
            AppLogger.w(TAG, "Overlay already showing, dismissing first");
            dismissOverlay();
        }

        try {
            // Inflate layout
            overlayView = LayoutInflater.from(this).inflate(
                R.layout.overlay_contact_card, null);

            // Setup window parameters
            layoutParams = createLayoutParams();

            // Add to window manager
            windowManager.addView(overlayView, layoutParams);
            isOverlayShowing = true;

            AppLogger.logOverlay("Displayed", "Phone: " + phoneNumber);

            // Setup UI interactions
            setupDismissButton();
            setupDragListeners();

            // Query contact info and update UI
            queryAndDisplayContact(phoneNumber);

        } catch (Exception e) {
            AppLogger.e(TAG, "✗ Failed to show overlay", e);
            stopSelf();
        }
    }

    /**
     * Query contact from database and update overlay UI
     */
    private void queryAndDisplayContact(String phoneNumber) {
        contactRepository.findByIncomingPhone(phoneNumber, new ContactRepository.ContactCallback() {
            @Override
            public void onSuccess(ContactEntity contact) {
                handler.post(() -> updateContactInfo(contact, phoneNumber));
            }

            @Override
            public void onNotFound() {
                handler.post(() -> showNoContactFound(phoneNumber));
            }

            @Override
            public void onError(Exception e) {
                AppLogger.e(TAG, "Database error", e);
                handler.post(() -> showNoContactFound(phoneNumber));
            }
        });
    }

    /**
     * Update overlay UI with contact information
     */
    private void updateContactInfo(ContactEntity contact, String phoneNumber) {
        if (overlayView == null) return;

        try {
            TextView nameView = overlayView.findViewById(R.id.contact_name);
            TextView oneLineView = overlayView.findViewById(R.id.contact_one_line);
            TextView memoView = overlayView.findViewById(R.id.contact_memo);
            TextView carView = overlayView.findViewById(R.id.contact_car_interest);
            TextView phoneView = overlayView.findViewById(R.id.contact_phone);

            nameView.setText(contact.name != null && !contact.name.isEmpty()
                ? contact.name : "이름 없음");

            oneLineView.setText(contact.oneLine);
            oneLineView.setVisibility(View.VISIBLE);

            if (contact.memo != null && !contact.memo.isEmpty()) {
                memoView.setText(contact.memo);
                memoView.setVisibility(View.VISIBLE);
            } else {
                memoView.setVisibility(View.GONE);
            }

            if (contact.carInterest != null && !contact.carInterest.isEmpty()) {
                carView.setText("관심 차량: " + contact.carInterest);
                carView.setVisibility(View.VISIBLE);
            } else {
                carView.setVisibility(View.GONE);
            }

            phoneView.setText(phoneNumber);

            AppLogger.i(TAG, "✓ Displayed contact: " + contact.name);
        } catch (Exception e) {
            AppLogger.e(TAG, "Error updating contact info", e);
        }
    }

    /**
     * Show overlay for unknown caller
     */
    private void showNoContactFound(String phoneNumber) {
        if (overlayView == null) return;

        try {
            TextView nameView = overlayView.findViewById(R.id.contact_name);
            TextView oneLineView = overlayView.findViewById(R.id.contact_one_line);
            TextView memoView = overlayView.findViewById(R.id.contact_memo);
            TextView carView = overlayView.findViewById(R.id.contact_car_interest);
            TextView phoneView = overlayView.findViewById(R.id.contact_phone);

            nameView.setText("연락처 없음");
            oneLineView.setText("등록되지 않은 번호입니다");
            oneLineView.setVisibility(View.VISIBLE);
            memoView.setVisibility(View.GONE);
            carView.setVisibility(View.GONE);
            phoneView.setText(phoneNumber);

            AppLogger.i(TAG, "Displayed unknown caller: " + phoneNumber);
        } catch (Exception e) {
            AppLogger.e(TAG, "Error showing no contact", e);
        }
    }

    /**
     * Create window layout parameters
     */
    private WindowManager.LayoutParams createLayoutParams() {
        int windowType;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            windowType = WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY;
        } else {
            windowType = WindowManager.LayoutParams.TYPE_PHONE;
        }

        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            windowType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
            PixelFormat.TRANSLUCENT
        );

        params.gravity = Gravity.TOP | Gravity.END;
        params.x = dpToPx(20);  // 20dp from right edge
        params.y = dpToPx(100); // 100dp from top

        return params;
    }

    /**
     * Setup dismiss button click listener
     */
    private void setupDismissButton() {
        ImageView dismissButton = overlayView.findViewById(R.id.dismiss_button);
        if (dismissButton != null) {
            dismissButton.setOnClickListener(v -> {
                AppLogger.d(TAG, "Dismiss button clicked");
                dismissOverlay();
                stopSelf();
            });
        }
    }

    /**
     * Setup drag functionality
     */
    private void setupDragListeners() {
        overlayView.setOnTouchListener(new View.OnTouchListener() {
            private int initialX, initialY;
            private float initialTouchX, initialTouchY;
            private long touchStartTime;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        initialX = layoutParams.x;
                        initialY = layoutParams.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        touchStartTime = System.currentTimeMillis();
                        return true;

                    case MotionEvent.ACTION_MOVE:
                        int deltaX = (int) (initialTouchX - event.getRawX());
                        int deltaY = (int) (event.getRawY() - initialTouchY);

                        layoutParams.x = initialX + deltaX;
                        layoutParams.y = initialY + deltaY;

                        windowManager.updateViewLayout(overlayView, layoutParams);
                        return true;

                    case MotionEvent.ACTION_UP:
                        // If it was a quick tap (not drag), treat as click
                        long touchDuration = System.currentTimeMillis() - touchStartTime;
                        if (touchDuration < 200) {
                            v.performClick();
                        }
                        return true;
                }
                return false;
            }
        });
    }

    /**
     * Dismiss overlay window
     */
    private void dismissOverlay() {
        if (isOverlayShowing && overlayView != null) {
            try {
                windowManager.removeView(overlayView);
                overlayView = null;
                isOverlayShowing = false;
                AppLogger.logOverlay("Dismissed", "Overlay removed");
            } catch (Exception e) {
                AppLogger.e(TAG, "Error dismissing overlay", e);
            }
        }
    }

    /**
     * Create notification for foreground service
     */
    private Notification createNotification() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "고객 정보 오버레이",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("전화 수신 시 고객 정보를 표시합니다");

            NotificationManager notificationManager = getSystemService(NotificationManager.class);
            if (notificationManager != null) {
                notificationManager.createNotificationChannel(channel);
            }
        }

        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            builder = new Notification.Builder(this, CHANNEL_ID);
        } else {
            builder = new Notification.Builder(this);
        }

        return builder
            .setContentTitle("고객 정보 표시 중")
            .setContentText("전화 정보를 확인하고 있습니다")
            .setSmallIcon(android.R.drawable.ic_menu_call)
            .build();
    }

    /**
     * Convert dp to pixels
     */
    private int dpToPx(int dp) {
        return (int) (dp * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onDestroy() {
        dismissOverlay();
        handler.removeCallbacksAndMessages(null);
        AppLogger.i(TAG, "OverlayWindowManager destroyed");
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
