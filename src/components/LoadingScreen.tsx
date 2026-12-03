import { useEffect, useState } from "react";
import { PawPrint } from "lucide-react";
import { LOADING_MESSAGES } from "../constants/masterData";

export default function LoadingScreen() {
    const [messageIndex, setMessageIndex] = useState(0);

    useEffect(() => {
        const timer = setInterval(() => {
            setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
        }, 2500);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-brand-soft px-6">
            <div className="mb-6 flex items-center gap-3">
                <img
                    src="MaiPet-Logo.png"
                    alt="MaiPet"
                    className="h-16 w-16 animate-bounce object-contain"
                />
                <h1 className="font-[var(--font-brand)] text-4xl text-brand">MaiPet</h1>
            </div>

            <div className="mb-5 flex items-center gap-3 text-brand">
                {[0, 1, 2, 3].map((i) => (
                    <PawPrint
                        key={i}
                        className="h-6 w-6 animate-pulse"
                        style={{ animationDelay: `${i * 180}ms` }}
                    />
                ))}
            </div>

            <p className="mb-4 text-center text-base font-medium text-slate-700">
                {LOADING_MESSAGES[messageIndex]}
            </p>

            <div className="relative h-1.5 w-48 overflow-hidden rounded-full bg-slate-200">
                <div className="animate-maipet-progress absolute top-0 h-full rounded-full bg-brand" />
            </div>
        </div>
    );
}
