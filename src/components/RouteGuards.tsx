import type { ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import LoadingScreen from "./LoadingScreen";

export function AdminRoute({ children }: { children: ReactNode }) {
    const { user, isAdmin, loading } = useAuth();

    if (loading) {
        return <LoadingScreen />;
    }

    if (!user) {
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    message: "Silakan masuk dengan akun admin untuk mengakses halaman ini.",
                    redirectTo: "/admin",
                }}
            />
        );
    }

    if (!isAdmin) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                        <ShieldAlert className="h-6 w-6" />
                    </div>
                    <h1 className="text-xl font-bold text-slate-800">Akses Ditolak</h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Halaman ini khusus untuk administrator MaiPet.
                    </p>
                    <Link
                        to="/"
                        className="mt-5 inline-block rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
                    >
                        Kembali ke Beranda
                    </Link>
                </div>
            </div>
        );
    }

    return <>{children}</>;
}
