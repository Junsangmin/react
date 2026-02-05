package com.yourname.customermemo.database;

import androidx.room.Dao;
import androidx.room.Insert;
import androidx.room.OnConflictStrategy;
import androidx.room.Query;
import androidx.room.Update;
import java.util.List;

@Dao
public interface ContactDao {

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insertAll(List<ContactEntity> contacts);

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insert(ContactEntity contact);

    @Update
    void update(ContactEntity contact);

    @Query("DELETE FROM contacts")
    void deleteAll();

    /**
     * Find by exact normalized phone
     */
    @Query("SELECT * FROM contacts WHERE normalized_phone = :normalizedPhone LIMIT 1")
    ContactEntity findByPhone(String normalizedPhone);

    /**
     * Find by phone variations (handles +82, 0 prefix, etc)
     * This query checks all three common Korean phone number formats
     */
    @Query("SELECT * FROM contacts WHERE " +
           "normalized_phone = :phone " +
           "OR normalized_phone = :phoneVariant1 " +
           "OR normalized_phone = :phoneVariant2 " +
           "LIMIT 1")
    ContactEntity findByPhoneVariations(
        String phone,
        String phoneVariant1,
        String phoneVariant2
    );

    @Query("SELECT COUNT(*) FROM contacts")
    int getContactCount();

    @Query("SELECT * FROM contacts ORDER BY updated_at DESC LIMIT 100")
    List<ContactEntity> getAllRecent();

    @Query("SELECT synced_at FROM contacts ORDER BY synced_at DESC LIMIT 1")
    String getLastSyncTime();
}
