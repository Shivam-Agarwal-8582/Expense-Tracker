import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

const AUTH_TOKEN_KEY = 'spendwise_native_jwt';

export const isNativePlatform = () => Capacitor.isNativePlatform();

export const isNativeAndroid = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

export const hapticImpact = async (level = 'light') => {
  if (!isNativePlatform()) return;
  try {
    const styleMap = {
      light: ImpactStyle.Light,
      medium: ImpactStyle.Medium,
      heavy: ImpactStyle.Heavy,
    };
    await Haptics.impact({ style: styleMap[level] || ImpactStyle.Light });
  } catch {
    // Ignore on unsupported devices
  }
};

export const hapticNotification = async (type = 'success') => {
  if (!isNativePlatform()) return;
  try {
    const typeMap = {
      success: NotificationType.Success,
      warning: NotificationType.Warning,
      error: NotificationType.Error,
    };
    await Haptics.notification({ type: typeMap[type] || NotificationType.Success });
  } catch {
    // Ignore on unsupported devices
  }
};

export const syncStatusBarTheme = async (theme = 'light') => {
  if (!isNativePlatform()) return;
  try {
    const isDark = theme === 'dark';
    await StatusBar.setStyle({
      style: isDark ? Style.Dark : Style.Light,
    });
    if (isNativeAndroid()) {
      await StatusBar.setBackgroundColor({
        color: isDark ? '#0B1120' : '#F8FAFC',
      });
    }
  } catch {
    // Ignore on web or unsupported OS versions
  }
};

export const hideSplashScreen = async () => {
  if (!isNativePlatform()) return;
  try {
    await SplashScreen.hide({ fadeOutDuration: 300 });
  } catch {
    // Ignore if already hidden
  }
};

let inMemoryToken = null;

export const NativeTokenStorage = {
  async getToken() {
    if (!isNativePlatform()) return null;
    if (inMemoryToken) return inMemoryToken;
    try {
      const { value } = await Preferences.get({ key: AUTH_TOKEN_KEY });
      inMemoryToken = value || null;
      return inMemoryToken;
    } catch {
      return null;
    }
  },
  async setToken(token) {
    if (!isNativePlatform() || !token) return;
    inMemoryToken = token;
    try {
      await Preferences.set({ key: AUTH_TOKEN_KEY, value: token });
    } catch {
      // ignore
    }
  },
  async clearToken() {
    inMemoryToken = null;
    if (!isNativePlatform()) return;
    try {
      await Preferences.remove({ key: AUTH_TOKEN_KEY });
    } catch {
      // ignore
    }
  },
};
