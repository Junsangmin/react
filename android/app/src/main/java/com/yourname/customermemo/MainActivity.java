package com.yourname.customermemo;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.yourname.customermemo.plugin.ContactsPlugin;
import com.yourname.customermemo.plugin.PermissionsPlugin;
import com.yourname.customermemo.util.AppLogger;

public class MainActivity extends BridgeActivity {

    private static final String TAG = "MainActivity";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Register custom Capacitor plugins
        registerPlugin(ContactsPlugin.class);
        registerPlugin(PermissionsPlugin.class);

        AppLogger.i(TAG, "MainActivity initialized with custom plugins");
    }
}
