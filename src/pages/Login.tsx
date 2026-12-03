import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Info, Lock, Mail } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

interface LoginLocationState {
    message?: string;
    redirectTo?: string;
}

function GoogleIcon() {
    return (
        <svg viewBox="0 0 256 262" className="h-5 w-5" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622 38.755 30.023 2.685.268c24.659-22.774 38.875-56.282 38.875-96.027"
            />
            <path
                fill="#34A853"
                d="M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055-34.523 0-63.824-22.773-74.269-54.25l-1.531.13-40.298 31.187-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1"
            />
            <path
                fill="#FBBC05"
                d="M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82 0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602l42.356-32.782"
            />
            <path
                fill="#EB4335"
                d="M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0 79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251"
            />
        </svg>
    );
}

export default function Login() {
    const location = useLocation();
    const navigate = useNavigate();
    const { signInWithEmail, signInWithGoogle } = useAuth();
    const routeState = (location.state as LoginLocationState | null) ?? null;

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!email.trim() || !password) {
            setError("Silakan isi email dan password.");
            return;
        }

        try {
            setIsLoading(true);
            setError(null);
            await signInWithEmail(email.trim(), password);
            navigate(routeState?.redirectTo || "/");
        } catch (err) {
            const msg = err instanceof Error ? err.message.toLowerCase() : "";
            if (msg.includes("invalid login credentials")) {
                setError("Email atau password salah.");
            } else if (msg.includes("email not confirmed")) {
                setError("Silakan verifikasi email Anda terlebih dahulu.");
            } else {
                setError(err instanceof Error ? err.message : "Terjadi kesalahan saat login.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogle = async () => {
        try {
            setIsLoading(true);
            setError(null);
            await signInWithGoogle();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal masuk dengan Google.");
            setIsLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-brand-soft p-4">
            <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="border-b border-slate-100 px-8 pt-8 pb-6 text-center">
                    <div className="mb-4 flex items-center justify-center gap-2.5">
                        <img src="MaiPet-Logo.png" alt="MaiPet" className="h-10 w-10" />
                        <span className="font-[var(--font-brand)] text-3xl text-brand">
                            MaiPet
                        </span>
                    </div>
                    <h1 className="text-xl font-bold text-slate-800">Selamat Datang Kembali</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Masuk untuk menemukan teman berbulu terbaik Anda
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 px-8 py-6">
                    {routeState?.message && (
                        <div className="flex items-start gap-2 rounded-lg border-l-4 border-brand bg-brand-soft px-3.5 py-2.5 text-sm text-brand-dark">
                            <Info className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{routeState.message}</span>
                        </div>
                    )}

                    {error && (
                        <div className="rounded-lg border-l-4 border-rose-500 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Email
                        </label>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Email Anda"
                                autoComplete="email"
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
                            />
                        </div>
                    </div>

                    <div>
                        <div className="mb-1 flex items-center justify-between">
                            <label className="text-xs font-semibold text-slate-700">Password</label>
                            {/* TBD: Wire to supabase.auth.resetPasswordForEmail */}
                            <button
                                type="button"
                                onClick={() =>
                                    alert("Fitur reset password sedang dalam pengembangan (TBD).")
                                }
                                className="cursor-pointer text-xs font-medium text-brand hover:underline"
                            >
                                Lupa Password?
                            </button>
                        </div>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Password Anda"
                                autoComplete="current-password"
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-10 text-sm outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600"
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full cursor-pointer rounded-lg bg-brand py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
                    >
                        {isLoading ? "Memproses..." : "Masuk"}
                    </button>

                    <div className="flex items-center gap-3 text-xs text-slate-400">
                        <div className="h-px flex-1 bg-slate-200" />
                        <span>atau</span>
                        <div className="h-px flex-1 bg-slate-200" />
                    </div>

                    <button
                        type="button"
                        onClick={handleGoogle}
                        disabled={isLoading}
                        className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                    >
                        <GoogleIcon />
                        Lanjutkan dengan Google
                    </button>

                    <p className="pt-1 text-center text-sm text-slate-600">
                        Belum punya akun?{" "}
                        <Link to="/register" className="font-semibold text-brand hover:underline">
                            Daftar Sekarang
                        </Link>
                    </p>
                </form>

                <div className="border-t border-slate-100 bg-slate-50 py-3.5 text-center text-xs text-slate-500">
                    <Link to="/" className="transition hover:text-brand">
                        Kembali ke Beranda
                    </Link>
                </div>
            </div>
        </div>
    );
}
