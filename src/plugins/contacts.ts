import { registerPlugin } from '@capacitor/core';
import type { Customer } from '../domain/models';

export interface PhoneContact {
  id: string;
  name: string;
  phone: string;
}

export interface ContactsPlugin {
  /**
   * Read phone contacts from system ContentProvider
   * @returns Promise with array of phone contacts
   */
  readPhoneContacts(): Promise<{ contacts: PhoneContact[]; count: number }>;

  /**
   * Sync contacts from IndexedDB to native Room database
   * @param options.customers - Array of customer objects from IndexedDB
   * @returns Promise with success status and count
   */
  syncContacts(options: { customers: Customer[] }): Promise<{ success: boolean; count: number }>;

  /**
   * Get sync information (contact count, last sync time)
   * @returns Promise with sync statistics
   */
  getSyncInfo(): Promise<{ contactCount: number; lastSync: number }>;
}

export interface PermissionsPlugin {
  /**
   * Request READ_CONTACTS permission (shows system dialog)
   */
  requestContactsPermission(): Promise<void>;

  /**
   * Request SYSTEM_ALERT_WINDOW permission (opens Settings)
   */
  requestOverlayPermission(): Promise<void>;

  /**
   * Request ROLE_CALL_SCREENING role (shows system dialog)
   */
  requestCallScreeningRole(): Promise<void>;

  /**
   * Request battery optimization exemption (opens Settings)
   */
  requestBatteryOptimization(): Promise<void>;

  /**
   * Check all permission statuses
   * @returns Object with all permission states
   */
  checkPermissions(): Promise<{
    contacts: boolean;
    overlay: boolean;
    callScreening: boolean;
    batteryOptimization: boolean;
    allGranted: boolean;
  }>;
}

const ContactsPluginImpl = registerPlugin<ContactsPlugin>('ContactsPlugin', {
  web: () => ({
    async readPhoneContacts() {
      console.warn('ContactsPlugin.readPhoneContacts() not available on web');
      return { contacts: [], count: 0 };
    },
    async syncContacts() {
      console.warn('ContactsPlugin.syncContacts() not available on web');
      return { success: false, count: 0 };
    },
    async getSyncInfo() {
      console.warn('ContactsPlugin.getSyncInfo() not available on web');
      return { contactCount: 0, lastSync: 0 };
    },
  }),
});

const PermissionsPluginImpl = registerPlugin<PermissionsPlugin>('PermissionsPlugin', {
  web: () => ({
    async requestContactsPermission() {
      console.warn('PermissionsPlugin.requestContactsPermission() not available on web');
    },
    async requestOverlayPermission() {
      console.warn('PermissionsPlugin.requestOverlayPermission() not available on web');
    },
    async requestCallScreeningRole() {
      console.warn('PermissionsPlugin.requestCallScreeningRole() not available on web');
    },
    async requestBatteryOptimization() {
      console.warn('PermissionsPlugin.requestBatteryOptimization() not available on web');
    },
    async checkPermissions() {
      console.warn('PermissionsPlugin.checkPermissions() not available on web');
      return { contacts: false, overlay: false, callScreening: false, batteryOptimization: false, allGranted: false };
    },
  }),
});

export { ContactsPluginImpl as ContactsPlugin, PermissionsPluginImpl as PermissionsPlugin };
