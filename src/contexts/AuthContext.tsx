import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export type UserRole = "user" | "admin";

interface AuthContextValue {
    user: User | null;
    role: UserRole | null;
    isAdmin: boolean;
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

async function fetchUserRole(userId: string): Promise<UserRole> {
    if (!supabase) return "user";
    const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

    if (error || !data) return "user";
    return data.role === "admin" ? "admin" : "user";
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [role, setRole] = useState<UserRole | null>(null);
    const [loading, setLoading] = useState<boolean>(Boolean(supabase));

    useEffect(() => {
        if (!supabase) return;
        let active = true;

        const syncSession = async (nextUser: User | null) => {
            if (!nextUser) {
                if (!active) return;
                setUser(null);
                setRole(null);
                setLoading(false);
                return;
            }

            const nextRole = await fetchUserRole(nextUser.id);
            if (!active) return;
            setUser(nextUser);
            setRole(nextRole);
            setLoading(false);
        };

        supabase.auth.getSession().then(({ data }) => {
            void syncSession(data.session?.user ?? null);
        });

        const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
            void syncSession(session?.user ?? null);
        });

        return () => {
            active = false;
            subscription.subscription.unsubscribe();
        };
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
            value={{
                user,
                role,
                isAdmin: role === "admin",
                loading,
                signInWithEmail,
                signUpWithEmail,
                signInWithGoogle,
                signOut,
            }}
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
