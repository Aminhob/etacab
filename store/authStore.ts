import * as SecureStore from "expo-secure-store";
import { create } from "zustand";

import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type AuthUser = {
  id: string;
  email: string | null;
};

interface AuthState {
  user: AuthUser | null;
  isReady: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const OFFLINE_USER_KEY = "etacab.offline-user";

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isReady: false,
  error: null,

  async hydrate() {
    const offlineUser = await SecureStore.getItemAsync(OFFLINE_USER_KEY);
    if (offlineUser) {
      set({ user: JSON.parse(offlineUser) as AuthUser, isReady: true });
      return;
    }

    if (!isSupabaseConfigured) {
      const localUser = { id: "local", email: null };
      await SecureStore.setItemAsync(OFFLINE_USER_KEY, JSON.stringify(localUser));
      set({ user: localUser, isReady: true });
      return;
    }

    const { data } = await supabase.auth.getUser();
    const user = data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
    set({ user, isReady: true });
  },

  async signIn(email, password) {
    if (!isSupabaseConfigured) {
      set({ error: "Supabase is not configured. Offline mode is available." });
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      set({ error: error.message });
      return;
    }

    set({ user: data.user ? { id: data.user.id, email: data.user.email ?? null } : null, error: null });
  },

  async signUp(email, password) {
    if (!isSupabaseConfigured) {
      set({ error: "Supabase is not configured. Offline mode is available." });
      return;
    }

    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      set({ error: error.message });
      return;
    }

    set({ user: data.user ? { id: data.user.id, email: data.user.email ?? null } : null, error: null });
  },

  async signOut() {
    await SecureStore.deleteItemAsync(OFFLINE_USER_KEY);
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    set({ user: null, error: null });
  }
}));
