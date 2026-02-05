package com.yourname.customermemo.database;

import androidx.room.Entity;
import androidx.room.PrimaryKey;
import androidx.room.Index;
import androidx.room.ColumnInfo;
import androidx.annotation.NonNull;

@Entity(
    tableName = "contacts",
    indices = {
        @Index(value = {"normalized_phone"}, unique = false),
        @Index(value = {"name"}, unique = false)
    }
)
public class ContactEntity {

    @PrimaryKey
    @NonNull
    @ColumnInfo(name = "id")
    public String id;  // nanoid from IndexedDB

    @ColumnInfo(name = "name")
    public String name;

    @NonNull
    @ColumnInfo(name = "phone")
    public String phone;  // original formatted phone

    @NonNull
    @ColumnInfo(name = "normalized_phone")
    public String normalizedPhone;  // digits only: "01012345678"

    @ColumnInfo(name = "car_interest")
    public String carInterest;

    @NonNull
    @ColumnInfo(name = "one_line")
    public String oneLine;  // Required summary

    @ColumnInfo(name = "memo")
    public String memo;

    @ColumnInfo(name = "tag_ids")
    public String tagIds;  // JSON array: ["price","fuel"]

    @ColumnInfo(name = "last_contact_at")
    public String lastContactAt;  // ISO string

    @NonNull
    @ColumnInfo(name = "created_at")
    public String createdAt;

    @NonNull
    @ColumnInfo(name = "updated_at")
    public String updatedAt;

    @ColumnInfo(name = "synced_at")
    public String syncedAt;  // Timestamp of last sync

    public ContactEntity() {
        // Room requires a no-arg constructor
    }
}
