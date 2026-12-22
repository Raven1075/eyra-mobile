import * as SecureStore from "expo-secure-store";
import type { AuthUser } from "../api/client";

const ACCESS_KEY = "eyra.access-token";
const REFRESH_KEY = "eyra.refresh-token";
const USER_KEY = "eyra.user";

export async function saveSession(
  accessToken: string,
  refreshToken: string,
  user: AuthUser
) {
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function readSession() {
  const [accessToken, refreshToken, rawUser] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_KEY),
    SecureStore.getItemAsync(REFRESH_KEY),
    SecureStore.getItemAsync(USER_KEY)
  ]);

  if (!accessToken || !refreshToken || !rawUser) return null;

  try {
    return {
      accessToken,
      refreshToken,
      user: JSON.parse(rawUser) as AuthUser
    };
  } catch {
    await clearSession();
    return null;
  }
}

export async function clearSession() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_KEY),
    SecureStore.deleteItemAsync(REFRESH_KEY),
    SecureStore.deleteItemAsync(USER_KEY)
  ]);
}