package com.yourname.customermemo.database;

import android.content.Context;
import android.util.Log;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class ContactRepository {

    private static final String TAG = "ContactRepository";
    private final ContactDao contactDao;
    private final ExecutorService executorService;

    public ContactRepository(Context context) {
        AppDatabase db = AppDatabase.getInstance(context);
        this.contactDao = db.contactDao();
        this.executorService = Executors.newSingleThreadExecutor();
        Log.d(TAG, "ContactRepository initialized");
    }

    public interface ContactCallback {
        void onSuccess(ContactEntity contact);
        void onNotFound();
        void onError(Exception e);
    }

    /**
     * Find contact by incoming phone number (handles variations)
     * Runs on background thread
     */
    public void findByIncomingPhone(String rawPhone, ContactCallback callback) {
        executorService.execute(() -> {
            try {
                String normalized = PhoneNumberUtils.normalizePhone(rawPhone);
                String[] variations = PhoneNumberUtils.getPhoneVariations(normalized);

                Log.d(TAG, "Searching for phone: " + rawPhone +
                          " → normalized: " + normalized);
                Log.d(TAG, "Variations: [" + variations[0] + ", " +
                          variations[1] + ", " + variations[2] + "]");

                ContactEntity contact = contactDao.findByPhoneVariations(
                    variations[0],
                    variations[1],
                    variations[2]
                );

                if (contact != null) {
                    Log.i(TAG, "✓ Contact found: " + contact.name +
                              " (" + contact.phone + ")");
                    callback.onSuccess(contact);
                } else {
                    Log.d(TAG, "✗ No contact found for: " + normalized);
                    callback.onNotFound();
                }
            } catch (Exception e) {
                Log.e(TAG, "Error finding contact", e);
                callback.onError(e);
            }
        });
    }

    /**
     * Sync contacts from IndexedDB (via Capacitor plugin)
     * Replaces all existing contacts
     */
    public void syncContacts(List<ContactEntity> contacts, Runnable onComplete) {
        executorService.execute(() -> {
            try {
                Log.i(TAG, "Starting sync of " + contacts.size() + " contacts");
                contactDao.deleteAll();
                contactDao.insertAll(contacts);
                Log.i(TAG, "✓ Synced " + contacts.size() + " contacts successfully");
                if (onComplete != null) onComplete.run();
            } catch (Exception e) {
                Log.e(TAG, "✗ Error syncing contacts", e);
            }
        });
    }

    /**
     * Get contact count (synchronous - use only for quick checks)
     */
    public int getContactCountSync() {
        return contactDao.getContactCount();
    }
}
