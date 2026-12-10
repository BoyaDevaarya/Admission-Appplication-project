import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [profileFailed, setProfileFailed] = useState(false);

  // 1. Restore the session (keeps the user logged in after refresh) and listen for changes.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setInitializing(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (!newSession) setProfile(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;

  const loadProfile = useCallback(async () => {
    if (!userId) return;
    setProfileFailed(false);
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error || !data) setProfileFailed(true);
    else setProfile(data);
  }, [userId]);

  // 2. Whenever the logged-in user changes, load their profile (the role comes from the database).
  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const profileReady = profile && profile.id === userId;
  const loading = initializing || (!!userId && !profileReady && !profileFailed);

  const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
  const signUp = ({ email, password, fullName, phone, dob }) =>
    supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, phone, dob } } });
  const signOut = () => supabase.auth.signOut();

  const value = {
    session,
    user: session?.user ?? null,
    profile: profileReady ? profile : null,
    loading,
    signIn,
    signUp,
    signOut,
    refreshProfile: loadProfile,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
