import { useState } from "react";
import { ArrowLeft, CheckCircle2, MapPin, MessageCircle, Phone, Tag } from "lucide-react";
import { formatIDR, formatWhatsAppNumber } from "../constants/masterData";
import type { Iklan } from "../types/iklan";

interface InfoDogModalProps {
    iklan: Iklan;
    onClose: () => void;
}

const FALLBACK_IMAGE = "MaiPet-Logo.png";

export default function InfoDogModal({ iklan, onClose }: InfoDogModalProps) {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageFailed, setImageFailed] = useState(false);

    const imgSrc = !imageFailed && iklan.gambar ? iklan.gambar : FALLBACK_IMAGE;
    const waNumber = formatWhatsAppNumber(iklan.kontak);
    const waMessage = encodeURIComponent(
        `Halo, saya tertarik dengan anjing "${iklan.judul}" yang Anda pasang di MaiPet.`
    );

    const badges = [
        iklan.microchip && { label: "MICROCHIP", tone: "blue" as const },
        iklan.obat_cacing && { label: "OBAT CACING", tone: "green" as const },
        iklan.stambum && { label: "STAMBUM", tone: "blue" as const },
        iklan.vaksin && { label: "VAKSIN", tone: "green" as const },
    ].filter((b): b is { label: string; tone: "blue" | "green" } => Boolean(b));

    const validDogs = (iklan.anjing ?? []).filter((d) => d.dob || d.kelamin || d.warna);

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                    <h2 className="text-lg font-bold text-slate-800">Detail Anjing</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali
                    </button>
                </div>

                <div className="overflow-y-auto p-5">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div className="relative min-h-64 overflow-hidden rounded-xl bg-slate-100">
                            {!imageLoaded && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-brand" />
                                </div>
                            )}
                            <img
                                src={imgSrc}
                                alt={iklan.judul}
                                onLoad={() => setImageLoaded(true)}
                                onError={() => {
                                    setImageFailed(true);
                                    setImageLoaded(true);
                                }}
                                className={`h-full w-full object-cover ${
                                    imageLoaded ? "opacity-100" : "opacity-0"
                                }`}
                            />
                        </div>

                        <div className="flex flex-col gap-3">
                            <div>
                                <h1 className="text-2xl leading-tight font-bold text-slate-800">
                                    {iklan.judul}
                                </h1>
                                <p className="mt-1 text-xl font-bold text-brand">
                                    {iklan.harga ? formatIDR(iklan.harga) : "Hubungi Penjual"}
                                </p>
                            </div>

                            {badges.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {badges.map((badge) => (
                                        <span
                                            key={badge.label}
                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                                badge.tone === "blue"
                                                    ? "bg-sky-50 text-sky-700"
                                                    : "bg-emerald-50 text-emerald-700"
                                            }`}
                                        >
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            {badge.label}
                                        </span>
                                    ))}
                                </div>
                            )}

                            <div className="space-y-2.5 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-600">
                                <div className="flex items-center gap-2.5">
                                    <MapPin className="h-4 w-4 shrink-0 text-rose-500" />
                                    <span>{iklan.lokasi}</span>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <Tag className="h-4 w-4 shrink-0 text-sky-500" />
                                    <span>{iklan.jenis}</span>
                                </div>
                                <div className="flex items-center gap-2.5">
                                    <Phone className="h-4 w-4 shrink-0 text-emerald-600" />
                                    <a
                                        href={`tel:${iklan.kontak}`}
                                        className="font-semibold text-brand hover:underline"
                                    >
                                        {iklan.kontak}
                                    </a>
                                </div>
                            </div>

                            <a
                                href={`https://wa.me/${waNumber}?text=${waMessage}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#128C7E]"
                            >
                                <MessageCircle className="h-5 w-5" />
                                Hubungi via WhatsApp
                            </a>
                        </div>
                    </div>

                    {validDogs.length > 0 && (
                        <div className="mt-6">
                            <h3 className="mb-2.5 border-b border-slate-100 pb-1.5 text-sm font-bold text-slate-800">
                                Detail Anjing ({validDogs.length})
                            </h3>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {validDogs.map((dog, idx) => (
                                    <div
                                        key={idx}
                                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
                                    >
                                        <span className="font-bold text-slate-800">
                                            Anjing #{idx + 1}
                                        </span>
                                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                                            {dog.kelamin && <span>Kelamin: {dog.kelamin}</span>}
                                            {dog.warna && <span>Warna: {dog.warna}</span>}
                                            {dog.dob && <span>Lahir: {dog.dob}</span>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="mt-6">
                        <h3 className="mb-2 border-b border-slate-100 pb-1.5 text-sm font-bold text-slate-800">
                            Deskripsi
                        </h3>
                        <p className="max-h-52 overflow-y-auto rounded-xl bg-slate-50 p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-slate-600">
                            {iklan.body.replace(/\\n/g, "\n")}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
