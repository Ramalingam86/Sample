import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  users: 'toolshare_users',
  session: 'toolshare_session',
  seeded: 'toolshare_seeded',
  communityTools: 'toolshare_tools_community',
  toolsForUser: (userId) => `toolshare_tools_${userId}`,
  bookings: 'toolshare_bookings',
  reviews: 'toolshare_reviews',
};

export async function readJSON(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[ToolShare] Could not read ${key}:`, error);
    return fallback;
  }
}

export async function writeJSON(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`[ToolShare] Could not write ${key}:`, error);
    throw error;
  }
}

export async function removeKey(key) {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.warn(`[ToolShare] Could not remove ${key}:`, error);
  }
}

export function createId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
