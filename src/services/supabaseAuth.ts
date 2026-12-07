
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

  return data.session;
}

// Log out the current user
export async function signOutWithSupabase() {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}

// Restore the current session
export async function getSupabaseSession() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session;
}
