import { Preferences } from '@capacitor/preferences';
import { isNativePlatform } from '../utils/nativeBridge';

const NOTIF_PREFS_KEY = 'spendwise_notification_prefs';

export const DEFAULT_NOTIFICATION_PREFS = {
  budgetAlerts: false,
  dailyReminder: false,
  monthlySummary: false,
};

export const notificationService = {
  async getPreferences() {
    if (isNativePlatform()) {
      try {
        const { value } = await Preferences.get({ key: NOTIF_PREFS_KEY });
        return value ? { ...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(value) } : DEFAULT_NOTIFICATION_PREFS;
      } catch {
        return DEFAULT_NOTIFICATION_PREFS;
      }
    }
    return DEFAULT_NOTIFICATION_PREFS;
  },

  async savePreferences(prefs) {
    if (isNativePlatform()) {
      await Preferences.set({
        key: NOTIF_PREFS_KEY,
        value: JSON.stringify(prefs),
      });
    }
    return prefs;
  },

  async requestPermissionIfNeeded() {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') return 'granted';
      if (Notification.permission === 'denied') return 'denied';
      return Notification.requestPermission();
    }
    return 'default';
  },
};
