import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Flame, LogOut, Shield } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

interface HeaderProps {
    onOpenPasang: () => void;
}

export default function Header({ onOpenPasang }: HeaderProps) {
    const navigate = useNavigate();
    const { user, isAdmin, signOut } = useAuth();
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 10);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const displayName =
        (user?.user_metadata?.full_name as string | undefined) ||
        user?.email?.split("@")[0] ||
        "User";
    const avatarUrl =
        (user?.user_metadata?.avatar_url as string | undefined) || "profile-default.png";

    const handlePasangClick = () => {
        if (!user) {
            navigate("/login", {
                state: {
                    message: "Silakan masuk terlebih dahulu untuk memasang iklan.",
                    redirectTo: "/?pasang=1",
                },
            });
            return;
        }
        onOpenPasang();
    };

    const handleLogout = async () => {
        try {
            await signOut();
            navigate("/");
        } catch (err) {
            console.error("Logout failed:", err);
        }
    };

    return (
        <header
            className={`sticky top-0 z-40 flex h-16 items-center justify-between bg-white px-4 transition-shadow sm:px-6 ${
                scrolled ? "shadow-md" : "shadow-sm"
            }`}
        >
            <Link to="/" className="flex items-center gap-2.5 no-underline">
                <img src="MaiPet-Logo.png" alt="MaiPet" className="h-9 w-9 object-contain" />
                <span className="font-[var(--font-brand)] text-2xl font-bold tracking-tight text-brand">
                    MaiPet
                </span>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
                {isAdmin && (
                    <Link
                        to="/admin"
                        className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark transition hover:bg-emerald-100 sm:text-sm"
                    >
                        <Shield className="h-3.5 w-3.5" />
                        <span>Admin</span>
                    </Link>
                )}

                <button
                    type="button"
                    onClick={handlePasangClick}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3.5 py-2 text-sm font-semibold text-accent-text shadow-xs transition hover:-translate-y-0.5 hover:bg-amber-200 sm:px-4"
                >
                    <span>Pasang Iklan</span>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-rose-500 shadow-2xs">
                        <Flame className="h-3.5 w-3.5" />
                    </span>
                </button>

                {!user ? (
                    <Link
                        to="/login"
                        className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                        <img
                            src="profile-default.png"
                            alt=""
                            className="h-6 w-6 rounded-full object-cover"
                        />
                        <span className="hidden sm:inline">Login / Register</span>
                    </Link>
                ) : (
                    <div className="flex items-center gap-2">
                        <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-brand-soft py-1 pr-3 pl-1.5 text-xs font-semibold text-brand sm:flex">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white">
                                {displayName[0]?.toUpperCase() || "U"}
                            </span>
                            <span className="max-w-32 truncate">{displayName}</span>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            title="Logout"
                            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                            <img
                                src={avatarUrl}
                                alt=""
                                className="h-5 w-5 rounded-full object-cover"
                            />
                            <LogOut className="h-3.5 w-3.5 sm:hidden" />
                            <span className="hidden sm:inline">Logout</span>
                        </button>
                    </div>
                )}
            </div>
        </header>
    );
}
