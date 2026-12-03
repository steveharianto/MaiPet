import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

interface AuthContextValue {
    user: User | null;
    loading: boolean;
    signInWithEmail: (email: string, password: string) => Promise<void>;
    signUpWithEmail: (email: string, password: string, displayName?: string) => Promise<void>;
    signInWithGoogle: () => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function requireAuth() {
    if (!supabase) {
        throw new Error("Supabase belum dikonfigurasi. Periksa file .env Anda.");
    }
    return supabase.auth;
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState<boolean>(Boolean(supabase));

    useEffect(() => {
        if (!supabase) return;

        supabase.auth.getSession().then(({ data }) => {
            setUser(data.session?.user ?? null);
            setLoading(false);
        });

        const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            setLoading(false);
        });

        return () => subscription.subscription.unsubscribe();
    }, []);

    const signInWithEmail = async (email: string, password: string) => {
        const { error } = await requireAuth().signInWithPassword({ email, password });
        if (error) throw error;
    };

    const signUpWithEmail = async (email: string, password: string, displayName?: string) => {
        const { error } = await requireAuth().signUp({
            email,
            password,
            options: displayName ? { data: { full_name: displayName } } : undefined,
        });
        if (error) throw error;
    };

    const signInWithGoogle = async () => {
        const { error } = await requireAuth().signInWithOAuth({
            provider: "google",
            options: { redirectTo: `${window.location.origin}${window.location.pathname}` },
        });
        if (error) throw error;
    };

    const signOut = async () => {
        const { error } = await requireAuth().signOut();
        if (error) throw error;
    };

    return (
        <AuthContext.Provider
            value={{ user, loading, signInWithEmail, signUpWithEmail, signInWithGoogle, signOut }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}
