package com.yourname.customermemo.plugin;

import android.database.Cursor;
import android.provider.ContactsContract;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.yourname.customermemo.database.ContactEntity;
import com.yourname.customermemo.database.ContactRepository;
import com.yourname.customermemo.database.PhoneNumberUtils;
import com.yourname.customermemo.util.AppLogger;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "ContactsPlugin")
public class ContactsPlugin extends Plugin {

    private static final String TAG = "ContactsPlugin";
    private ContactRepository contactRepository;

    @Override
    public void load() {
        contactRepository = new ContactRepository(getContext());
        AppLogger.i(TAG, "ContactsPlugin loaded");
    }

    /**
     * Sync contacts from IndexedDB to Room
     * Called from JavaScript with array of customer objects
     */
    @PluginMethod
    public void syncContacts(PluginCall call) {
        try {
            JSArray customersJson = call.getArray("customers");
            if (customersJson == null) {
                AppLogger.e(TAG, "syncContacts called with null customers array");
                call.reject("customers array is required");
                return;
            }

            AppLogger.logSync("Received " + customersJson.length() + " customers from JS");

            List<ContactEntity> contacts = new ArrayList<>();

            // Convert JSArray to JSONArray via string
            String jsonString = customersJson.toString();
            JSONArray jsonArray = new JSONArray(jsonString);

            for (int i = 0; i < jsonArray.length(); i++) {
                JSONObject customerJson = jsonArray.getJSONObject(i);

                ContactEntity contact = new ContactEntity();
                contact.id = customerJson.getString("id");
                contact.name = customerJson.optString("name", null);
                contact.phone = customerJson.getString("phone");
                contact.normalizedPhone = PhoneNumberUtils.normalizePhone(contact.phone);
                contact.carInterest = customerJson.optString("carInterest", null);
                contact.oneLine = customerJson.getString("oneLine");
                contact.memo = customerJson.optString("memo", null);

                // tagIds is an array, convert to JSON string
                if (customerJson.has("tagIds")) {
                    contact.tagIds = customerJson.getJSONArray("tagIds").toString();
                } else {
                    contact.tagIds = "[]";
                }

                contact.lastContactAt = customerJson.optString("lastContactAt", null);
                contact.createdAt = customerJson.getString("createdAt");
                contact.updatedAt = customerJson.getString("updatedAt");
                contact.syncedAt = new java.util.Date().toString();

                contacts.add(contact);

                AppLogger.d(TAG, "Parsed contact: " + contact.name +
                                " (" + contact.normalizedPhone + ")");
            }

            contactRepository.syncContacts(contacts, () -> {
                JSObject result = new JSObject();
                result.put("success", true);
                result.put("count", contacts.size());
                AppLogger.logSync("✓ Successfully synced " + contacts.size() + " contacts");
                call.resolve(result);
            });

        } catch (JSONException e) {
            AppLogger.e(TAG, "JSON parsing error in syncContacts", e);
            call.reject("Failed to parse contacts: " + e.getMessage(), e);
        } catch (Exception e) {
            AppLogger.e(TAG, "Error in syncContacts", e);
            call.reject("Failed to sync contacts: " + e.getMessage(), e);
        }
    }

    /**
     * Get sync statistics
     */
    @PluginMethod
    public void getSyncInfo(PluginCall call) {
        try {
            // Note: This is a sync call, should only be used for quick checks
            int count = contactRepository.getContactCountSync();

            JSObject result = new JSObject();
            result.put("contactCount", count);
            result.put("lastSync", System.currentTimeMillis());

            AppLogger.d(TAG, "getSyncInfo: " + count + " contacts");
            call.resolve(result);
        } catch (Exception e) {
            AppLogger.e(TAG, "Error in getSyncInfo", e);
            call.reject("Failed to get sync info", e);
        }
    }

    /**
     * Read phone contacts from system ContentProvider
     * Returns array of contacts with id, name, and phone number
     */
    @PluginMethod
    public void readPhoneContacts(PluginCall call) {
        try {
            JSArray contacts = new JSArray();
            int count = 0;

            AppLogger.i(TAG, "Starting to read phone contacts...");

            Cursor cursor = getContext().getContentResolver().query(
                ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                new String[] {
                    ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
                    ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                    ContactsContract.CommonDataKinds.Phone.NUMBER
                },
                null,
                null,
                ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " COLLATE LOCALIZED ASC"
            );

            if (cursor != null) {
                AppLogger.i(TAG, "Total cursor count: " + cursor.getCount());

                int idIndex = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.CONTACT_ID);
                int nameIndex = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME);
                int numberIndex = cursor.getColumnIndex(ContactsContract.CommonDataKinds.Phone.NUMBER);

                while (cursor.moveToNext()) {
                    String contactId = cursor.getString(idIndex);
                    String name = cursor.getString(nameIndex);
                    String phone = cursor.getString(numberIndex);

                    if (phone != null && !phone.trim().isEmpty()) {
                        JSObject contact = new JSObject();
                        contact.put("id", contactId + "-" + count);
                        contact.put("name", name != null ? name : "");
                        contact.put("phone", phone);
                        contacts.put(contact);
                        count++;

                        if (count <= 10) {
                            AppLogger.d(TAG, "Contact: " + name + " - " + phone);
                        }
                    }
                }
                cursor.close();
                AppLogger.i(TAG, "Processed " + count + " valid contacts");
            }

            JSObject result = new JSObject();
            result.put("contacts", contacts);
            result.put("count", contacts.length());

            AppLogger.i(TAG, "Returning " + contacts.length() + " contacts to JS");
            call.resolve(result);
        } catch (Exception e) {
            AppLogger.e(TAG, "Error reading phone contacts", e);
            call.reject("Failed to read phone contacts: " + e.getMessage(), e);
        }
    }
}
