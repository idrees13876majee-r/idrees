import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { fetchProfile, updateProfile } from './api';
import type { Profile, Role } from './types';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (values: SignUpValues) => Promise<{ needsConfirmation: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  saveProfile: (values: { full_name: string; phone: string }) => Promise<void>;
}

export interface SignUpValues {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: Role;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      return;
    }
    // The profile row is created by a database trigger on signup; retry
    // briefly in case the session arrives a moment before the row.
    for (let attempt = 0; attempt < 4; attempt++) {
      const p = await fetchProfile(user.id).catch(() => null);
      if (p) {
        setProfile(p);
        return;
      }
      await new Promise((r) => setTimeout(r, 350));
    }
    setProfile(null);
  }, []);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session);
        return loadProfile(data.session?.user ?? null);
      })
      .finally(() => setLoading(false));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      (async () => {
        await loadProfile(nextSession?.user ?? null);
      })();
    });
    return () => subscription.unsubscribe();
  }, [loadProfile]);

  async function signUp(values: SignUpValues) {
    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        data: { full_name: values.fullName.trim(), phone: values.phone.trim(), role: values.role },
      },
    });
    if (error) throw error;
    if (data.session) {
      await loadProfile(data.user);
      return { needsConfirmation: false };
    }
    return { needsConfirmation: true };
  }

  async function signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    await loadProfile(data.user);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
    setSession(null);
  }

  async function resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + '/reset-password',
    });
    if (error) throw error;
  }

  async function updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }

  async function saveProfile(values: { full_name: string; phone: string }) {
    if (!session?.user) throw new Error('Not signed in');
    await updateProfile(session.user.id, values);
    await loadProfile(session.user);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        resetPassword,
        updatePassword,
        refreshProfile: () => loadProfile(session?.user ?? null),
        saveProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
