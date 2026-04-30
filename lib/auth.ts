"use client";

import { useState, useEffect } from "react";
import { getBrowserClient, isSupabaseConfigured } from "./supabase";

export async function signIn(email: string, password: string): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured) return { error: "Supabase not configured" };
  const { error } = await getBrowserClient().auth.signInWithPassword({ email, password });
  return { error: error?.message ?? null };
}

export async function signOut(): Promise<void> {
  if (!isSupabaseConfigured) return;
  await getBrowserClient().auth.signOut();
}

export function useAdmin(): { isAdmin: boolean; isLoading: boolean } {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    const client = getBrowserClient();

    client.auth.getSession().then(({ data: { session } }) => {
      setIsAdmin(!!session?.user);
      setIsLoading(false);
    });

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setIsAdmin(!!session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { isAdmin, isLoading };
}
