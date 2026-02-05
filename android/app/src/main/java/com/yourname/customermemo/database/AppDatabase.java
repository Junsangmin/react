package com.yourname.customermemo.database;

import android.content.Context;
import android.util.Log;
import androidx.room.Database;
import androidx.room.Room;
import androidx.room.RoomDatabase;

@Database(entities = {ContactEntity.class}, version = 1, exportSchema = false)
public abstract class AppDatabase extends RoomDatabase {

    private static final String TAG = "AppDatabase";
    private static final String DB_NAME = "customer_memo_native.db";
    private static volatile AppDatabase INSTANCE;

    public abstract ContactDao contactDao();

    /**
     * Thread-safe singleton instance
     */
    public static AppDatabase getInstance(Context context) {
        if (INSTANCE == null) {
            synchronized (AppDatabase.class) {
                if (INSTANCE == null) {
                    Log.i(TAG, "Creating database instance: " + DB_NAME);
                    INSTANCE = Room.databaseBuilder(
                        context.getApplicationContext(),
                        AppDatabase.class,
                        DB_NAME
                    )
                    .fallbackToDestructiveMigration()  // Simple strategy for v1
                    .build();
                    Log.i(TAG, "Database created successfully");
                }
            }
        }
        return INSTANCE;
    }
}
