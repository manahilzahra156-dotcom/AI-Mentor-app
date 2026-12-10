
import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "ai_mentor_jwt";
const CACHED_USER_ID_KEY = "ai_mentor_cached_user_id";

export async function saveToken(token: string) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken() {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

export async function removeToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function saveCachedUserId(userId: string) {
  if (!userId.trim()) {
    throw new Error("A valid user ID is required.");
  }

  await SecureStore.setItemAsync(CACHED_USER_ID_KEY, userId);
}

export async function getCachedUserId() {
  return await SecureStore.getItemAsync(CACHED_USER_ID_KEY);
}

export async function removeCachedUserId() {
  await SecureStore.deleteItemAsync(CACHED_USER_ID_KEY);
}
