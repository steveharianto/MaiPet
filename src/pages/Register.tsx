import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

function evaluatePassword(password: string) {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    const labels = ["Sangat lemah", "Lemah", "Sedang", "Kuat", "Sangat kuat"];
    const barColors = [
        "bg-slate-200",
        "bg-rose-500",
        "bg-amber-500",
        "bg-sky-500",
        "bg-emerald-500",
    ];
    return { score, label: labels[score], barColor: barColors[score] };
}

export default function Register() {
    const navigate = useNavigate();
    const { signUpWithEmail } = useAuth();
    const [displayName, setDisplayName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const strength = useMemo(() => evaluatePassword(password), [password]);
    const mismatch = Boolean(confirmPassword && password !== confirmPassword);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!email.trim() || !password) {
            setError("Silakan isi semua field yang diperlukan.");
            return;
        }
        if (password.length < 8) {
            setError("Password harus minimal 8 karakter.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Password dan konfirmasi password tidak cocok.");
            return;
        }

        try {
            setIsLoading(true);
            setError(null);
            await signUpWithEmail(email.trim(), password, displayName.trim() || undefined);
            alert("Akun berhasil dibuat! Cek email Anda jika verifikasi diaktifkan.");
            navigate("/login");
        } catch (err) {
            const msg = err instanceof Error ? err.message.toLowerCase() : "";
            if (msg.includes("already registered")) {
                setError("Email sudah terdaftar, silakan gunakan email lain.");
            } else {
                setError(err instanceof Error ? err.message : "Terjadi kesalahan saat registrasi.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const inputClass =
        "w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15";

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
                    <h1 className="text-xl font-bold text-slate-800">Buat Akun Baru</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Daftar untuk mulai menjelajahi teman berbulu
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 px-8 py-6">
                    {error && (
                        <div className="rounded-lg border-l-4 border-rose-500 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Nama <span className="font-normal text-slate-400">(opsional)</span>
                        </label>
                        <div className="relative">
                            <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                placeholder="Nama Anda"
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Email <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Email Anda"
                                autoComplete="email"
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Password <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Buat password (min. 8 karakter)"
                                autoComplete="new-password"
                                className={`${inputClass} pr-10`}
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

                        {password && (
                            <div className="mt-2">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                                        <div
                                            className={`h-full transition-all ${strength.barColor}`}
                                            style={{ width: `${strength.score * 25}%` }}
                                        />
                                    </div>
                                    <span className="text-[11px] font-medium text-slate-600">
                                        {strength.label}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                            Konfirmasi Password <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type={showPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Ulangi password"
                                autoComplete="new-password"
                                className={`${inputClass} ${
                                    mismatch ? "border-rose-400 focus:border-rose-500" : ""
                                }`}
                            />
                        </div>
                        {mismatch && (
                            <p className="mt-1 text-xs text-rose-500">Password tidak cocok</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full cursor-pointer rounded-lg bg-brand py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
                    >
                        {isLoading ? "Mendaftar..." : "Daftar Akun"}
                    </button>

                    <p className="pt-1 text-center text-sm text-slate-600">
                        Sudah punya akun?{" "}
                        <Link to="/login" className="font-semibold text-brand hover:underline">
                            Masuk Sekarang
                        </Link>
                    </p>
                </form>

                <div className="space-y-1 border-t border-slate-100 bg-slate-50 px-6 py-3.5 text-center text-xs text-slate-500">
                    {/* TBD: Add Terms & Conditions page link */}
                    <p>Dengan mendaftar, Anda menyetujui Syarat &amp; Ketentuan MaiPet</p>
                    <Link to="/" className="inline-block transition hover:text-brand">
                        Kembali ke Beranda
                    </Link>
                </div>
            </div>
        </div>
    );
}
