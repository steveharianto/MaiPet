import { useState } from "react";
import { Search } from "lucide-react";
import { DOG_BREEDS } from "../constants/masterData";

interface CategorySidebarProps {
    selectedBreeds: string[];
    onToggleBreed: (breed: string) => void;
}

export default function CategorySidebar({ selectedBreeds, onToggleBreed }: CategorySidebarProps) {
    const [query, setQuery] = useState("");

    const filteredBreeds = DOG_BREEDS.filter((breed) =>
        breed.toLowerCase().includes(query.trim().toLowerCase())
    );

    return (
        <aside className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
            <h2 className="mb-2.5 text-sm font-bold text-slate-800">Jenis Anjing</h2>

            <div className="relative mb-3">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari jenis anjing..."
                    className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-700 outline-none transition focus:border-brand focus:bg-white"
                />
            </div>

            <div className="flex max-h-[60vh] flex-row gap-1.5 overflow-x-auto pb-1 lg:max-h-[70vh] lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0">
                {filteredBreeds.map((breed) => {
                    const selected = selectedBreeds.includes(breed);
                    return (
                        <button
                            key={breed}
                            type="button"
                            onClick={() => onToggleBreed(breed)}
                            className={`shrink-0 cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition sm:text-sm ${
                                selected
                                    ? "border-brand-dark bg-brand font-semibold text-white shadow-xs"
                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            }`}
                        >
                            {breed}
                        </button>
                    );
                })}
            </div>
        </aside>
    );
}
