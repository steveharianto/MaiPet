import { useState } from "react";
import { MapPin, Tag } from "lucide-react";
import { formatIDR } from "../constants/masterData";
import type { Iklan } from "../types/iklan";

interface CardDogProps {
    iklan: Iklan;
    onSelect: (iklan: Iklan) => void;
}

const FALLBACK_IMAGE = "MaiPet-Logo.png";

export default function CardDog({ iklan, onSelect }: CardDogProps) {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageFailed, setImageFailed] = useState(false);

    const isPriority = iklan.rank.startsWith("Priority");
    const imgSrc = !imageFailed && iklan.gambar ? iklan.gambar : FALLBACK_IMAGE;

    const badges = [
        iklan.microchip && { label: "MICROCHIP", tone: "blue" as const },
        iklan.obat_cacing && { label: "OBAT CACING", tone: "green" as const },
        iklan.stambum && { label: "STAMBUM", tone: "blue" as const },
        iklan.vaksin && { label: "VAKSIN", tone: "green" as const },
    ].filter((b): b is { label: string; tone: "blue" | "green" } => Boolean(b));

    return (
        <article
            onClick={() => onSelect(iklan)}
            className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                isPriority ? "border-brand" : "border-slate-200"
            }`}
        >
            <div className="relative h-36 w-full bg-slate-100">
                {!imageLoaded && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-brand" />
                    </div>
                )}
                <img
                    src={imgSrc}
                    alt={iklan.judul}
                    loading="lazy"
                    onLoad={() => setImageLoaded(true)}
                    onError={() => {
                        setImageFailed(true);
                        setImageLoaded(true);
                    }}
                    className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
                        imageLoaded ? "opacity-100" : "opacity-0"
                    }`}
                />
                {isPriority && (
                    <span className="absolute top-2 right-2 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-xs">
                        PREMIUM
                    </span>
                )}
            </div>

            <div className="flex flex-1 flex-col p-3">
                <h3 className="mb-1 truncate text-sm font-bold text-slate-800">{iklan.judul}</h3>

                <p className="mb-1.5 text-sm font-bold text-brand">
                    {iklan.harga ? formatIDR(iklan.harga) : "Hubungi Penjual"}
                </p>

                <p className="mb-2 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin
                        className={`h-3.5 w-3.5 shrink-0 ${
                            isPriority ? "text-brand" : "text-sky-500"
                        }`}
                    />
                    <span className="truncate">{iklan.lokasi}</span>
                </p>

                <div className="mb-2.5 inline-flex w-fit items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    <Tag
                        className={`h-3 w-3 shrink-0 ${
                            isPriority ? "text-brand" : "text-sky-500"
                        }`}
                    />
                    <span className="truncate">{iklan.jenis}</span>
                </div>

                {badges.length > 0 && (
                    <div className="mt-auto flex flex-wrap gap-1">
                        {badges.map((badge) => (
                            <span
                                key={badge.label}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                    badge.tone === "blue"
                                        ? "bg-sky-50 text-sky-700"
                                        : "bg-emerald-50 text-emerald-700"
                                }`}
                            >
                                {badge.label}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </article>
    );
}
