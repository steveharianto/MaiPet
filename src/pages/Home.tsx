import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, X } from "lucide-react";
import CardDog from "../components/CardDog";
import CategorySidebar from "../components/CategorySidebar";
import Header from "../components/Header";
import InfoDogModal from "../components/InfoDogModal";
import LoadingScreen from "../components/LoadingScreen";
import PasangIklanModal from "../components/PasangIklanModal";
import { useAuth } from "../contexts/AuthContext";
import { isSupabaseConfigured } from "../lib/supabase";
import { fetchActiveIklan } from "../services/iklanService";
import type { Iklan } from "../types/iklan";

export default function Home() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [iklanList, setIklanList] = useState<Iklan[] | null>(null);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [showPasang, setShowPasang] = useState(false);
    const [selectedIklan, setSelectedIklan] = useState<Iklan | null>(null);

    const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);

    const selectedBreeds = useMemo(() => {
        const param = searchParams.get("filterType");
        return param ? param.split(",").filter(Boolean) : [];
    }, [searchParams]);

    const wantsPasang = searchParams.get("pasang") === "1";
    const isPasangOpen = Boolean(user) && (showPasang || wantsPasang);

    const loadIklan = useCallback(async () => {
        try {
            const data = await fetchActiveIklan();
            setFetchError(null);
            setIklanList(data);
        } catch (err) {
            console.error("Failed to fetch listings:", err);
            setFetchError("Gagal memuat daftar iklan dari Supabase.");
            setIklanList([]);
        }
    }, []);

    useEffect(() => {
        let active = true;
        fetchActiveIklan()
            .then((data) => {
                if (!active) return;
                setFetchError(null);
                setIklanList(data);
            })
            .catch((err) => {
                if (!active) return;
                console.error("Failed to fetch listings:", err);
                setFetchError("Gagal memuat daftar iklan dari Supabase.");
                setIklanList([]);
            });
        return () => {
            active = false;
        };
    }, []);

    const closePasang = () => {
        setShowPasang(false);
        if (wantsPasang) {
            const next = new URLSearchParams(location.search);
            next.delete("pasang");
            const qs = next.toString();
            navigate(qs ? `/?${qs}` : "/", { replace: true });
        }
    };

    const updateBreedFilters = (nextBreeds: string[]) => {
        const next = new URLSearchParams(location.search);
        if (nextBreeds.length > 0) {
            next.set("filterType", nextBreeds.join(","));
        } else {
            next.delete("filterType");
        }
        const qs = next.toString();
        navigate(qs ? `/?${qs}` : "/");
    };

    const toggleBreed = (breed: string) => {
        const next = selectedBreeds.includes(breed)
            ? selectedBreeds.filter((b) => b !== breed)
            : [...selectedBreeds, breed];
        updateBreedFilters(next);
    };

    const filteredIklan = useMemo(() => {
        if (!iklanList) return [];
        if (selectedBreeds.length === 0) return iklanList;
        return iklanList.filter((item) => selectedBreeds.includes(item.jenis));
    }, [iklanList, selectedBreeds]);

    if (iklanList === null) {
        return <LoadingScreen />;
    }

    return (
        <>
            <div className={isPasangOpen || selectedIklan ? "pointer-events-none blur-xs" : ""}>
                <Header onOpenPasang={() => setShowPasang(true)} />

                {/* Hero */}
                <section className="relative mb-6 h-60 w-full overflow-hidden sm:h-72">
                    <img
                        src="header-pic.jpg"
                        alt="MaiPet Hero"
                        className="h-full w-full object-cover object-[center_20%]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/25 to-transparent" />
                    <div className="absolute inset-0 mx-auto flex max-w-7xl items-center px-6">
                        <h1 className="max-w-md text-3xl leading-tight font-bold text-white drop-shadow-sm sm:text-5xl">
                            Let your paw-some connection begin!
                        </h1>
                    </div>
                </section>

                {/* Main Content */}
                <main className="mx-auto max-w-7xl px-4 pb-12 sm:px-6">
                    {!isSupabaseConfigured && (
                        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>
                                Supabase belum dikonfigurasi. Salin <code>.env.example</code> ke{" "}
                                <code>.env</code> dan isi kredensial project Supabase Anda.
                            </span>
                        </div>
                    )}

                    {fetchError && (
                        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{fetchError}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
                        <CategorySidebar
                            selectedBreeds={selectedBreeds}
                            onToggleBreed={toggleBreed}
                        />

                        <section>
                            <div className="mb-3 flex items-center justify-between">
                                <h2 className="text-base font-bold text-slate-800">Papan Iklan</h2>
                                {/* TBD: Add keyword search, city filter, and sort selector here */}
                                <span className="text-xs text-slate-500">
                                    {filteredIklan.length} iklan aktif
                                </span>
                            </div>

                            <div className="mb-4 flex flex-wrap items-center gap-2">
                                {selectedBreeds.length > 0 ? (
                                    selectedBreeds.map((breed) => (
                                        <button
                                            key={breed}
                                            type="button"
                                            onClick={() => toggleBreed(breed)}
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-brand bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark transition hover:bg-emerald-100"
                                        >
                                            <span>{breed}</span>
                                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand text-white">
                                                <X className="h-2.5 w-2.5" />
                                            </span>
                                        </button>
                                    ))
                                ) : (
                                    <p className="text-xs text-slate-500 italic">
                                        Tidak ada filter yang diterapkan. Pilih jenis anjing dari
                                        menu.
                                    </p>
                                )}
                            </div>

                            {filteredIklan.length > 0 ? (
                                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                                    {filteredIklan.map((iklan) => (
                                        <CardDog
                                            key={iklan.id}
                                            iklan={iklan}
                                            onSelect={setSelectedIklan}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
                                    Belum ada iklan aktif yang sesuai dengan filter.
                                </div>
                            )}
                        </section>
                    </div>
                </main>
            </div>

            {isPasangOpen && (
                <PasangIklanModal onClose={closePasang} onCreated={loadIklan} />
            )}

            {selectedIklan && (
                <InfoDogModal iklan={selectedIklan} onClose={() => setSelectedIklan(null)} />
            )}
        </>
    );
}
