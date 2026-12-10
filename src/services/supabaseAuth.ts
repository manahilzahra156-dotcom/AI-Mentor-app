
import {
  removeCachedUserId,
  saveCachedUserId,
} from "./authStorage";
import { supabase } from "./supabase";

// Register a new user
export async function signUpWithSupabase(
  email: string,
  password: string,
  fullName: string
) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: {
        full_name: fullName.trim(),
      },
    },
  });

  if (error) {
    throw error;
  }

  if (data.session?.user.id) {
    await saveCachedUserId(data.session.user.id);
  }

  return data;
}

// Log in an existing user
export async function signInWithSupabase(
  email: string,
  password: string
) {
  const startTime = Date.now();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  console.log(
    "Supabase authentication time:",
    Date.now() - startTime,
    "ms"
  );

  if (error) {
    throw error;
  }

  if (!data.session) {
    throw new Error("Supabase login did not return a session.");
  }

  await saveCachedUserId(data.session.user.id);

  return data.session;
}

// Log out the current device
export async function signOutWithSupabase() {
  const { error } = await supabase.auth.signOut({
    scope: "local",
  });

  if (error) {
    throw error;
  }

  await removeCachedUserId();
}

// Restore the current session
export async function getSupabaseSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session;
}
