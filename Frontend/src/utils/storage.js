const LEGACY_LOCAL_KEYS = [
  'teka_auth_token',
  'teka_refresh_token',
  'teka_user_profile',
  'teka_theme_mode',
  'teka_active_quiz',
];

export function clearLegacyLocalStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    LEGACY_LOCAL_KEYS.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore storage access errors
  }
}

export const storage = {
  get: (key, defaultValue = null) => {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) return defaultValue;
      const item = window.sessionStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.warn(`Error reading sessionStorage key "${key}":`, e);
      return defaultValue;
    }
  },

  set: (key, value) => {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) return;
      window.sessionStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn(`Error writing to sessionStorage key "${key}":`, e);
    }
  },

  remove: (key) => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(key);
      }
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch (e) {
      console.warn(`Error removing storage key "${key}":`, e);
    }
  },

  clear: () => {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.clear();
      }
    } catch (e) {
      console.warn('Error clearing sessionStorage:', e);
    }
  },
};
