import AsyncStorage from "@react-native-async-storage/async-storage";

export const storage = {
  getItem: async <T>(key: string, defaultValue: T): Promise<T> => {
    try {
      const value = await AsyncStorage.getItem(key);
      return value !== null ? (value as unknown as T) : defaultValue;
    } catch (error) {
      return defaultValue;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (error) {}
  },
};
