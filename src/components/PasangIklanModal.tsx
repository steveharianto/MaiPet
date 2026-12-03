import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    Copy,
    ExternalLink,
    Info,
    MessageCircle,
    Plus,
    QrCode,
    Landmark,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import {
    AD_PACKAGES,
    DOG_BREEDS,
    INDONESIAN_CITIES,
    formatIDR,
    formatWhatsAppNumber,
    getPackageById,
} from "../constants/masterData";
import { useAuth } from "../contexts/AuthContext";
import { createIklan, uploadIklanImage, uploadPaymentProof } from "../services/iklanService";
import {
    DEFAULT_PAYMENT_SETTINGS,
    fetchPaymentSettings,
} from "../services/paymentSettingsService";
import type { AdPackage, AnjingInfo, IklanFormData, PaymentMethod } from "../types/iklan";
import type { PaymentSettings } from "../types/payment";

interface PasangIklanModalProps {
    onClose: () => void;
    onCreated?: () => void;
}

const STEPS = [
    "Info Dasar",
    "Deskripsi & Foto",
    "Detail Anjing",
    "Paket Iklan",
    "Pembayaran",
] as const;

const EMPTY_DOG: AnjingInfo = { dob: "", kelamin: "", warna: "" };

const INITIAL_FORM: IklanFormData = {
    judul: "",
    jenis: "",
    kontak: "",
    lokasi: "",
    harga: null,
    microchip: false,
    obat_cacing: false,
    stambum: false,
    vaksin: false,
    rank: "",
    anjing: [{ ...EMPTY_DOG }],
    body: "",
    gambar: "",
    payment_method: "QRIS",
    payment_proof_url: "",
};

const HEALTH_FIELDS: { key: "microchip" | "obat_cacing" | "stambum" | "vaksin"; label: string }[] = [
    { key: "microchip", label: "Microchip" },
    { key: "obat_cacing", label: "Obat Cacing" },
    { key: "stambum", label: "Stambum" },
    { key: "vaksin", label: "Vaksin" },
];

export default function PasangIklanModal({ onClose, onCreated }: PasangIklanModalProps) {
    const { user } = useAuth();
    const [form, setForm] = useState<IklanFormData>(INITIAL_FORM);
    const [step, setStep] = useState(0);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [proofFile, setProofFile] = useState<File | null>(null);
    const [proofPreview, setProofPreview] = useState<string | null>(null);
    const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
        DEFAULT_PAYMENT_SETTINGS
    );
    const [copiedAccount, setCopiedAccount] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        let active = true;
        fetchPaymentSettings()
            .then((data) => {
                if (active) setPaymentSettings(data);
            })
            .catch((err) => {
                console.error("Failed to fetch payment settings:", err);
            });
        return () => {
            active = false;
        };
    }, []);

    const updateField = <K extends keyof IklanFormData>(key: K, value: IklanFormData[K]) => {
        setForm((prev) => ({ ...prev, [key]: value }));
        setErrors((prev) => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    const validateStep = (targetStep: number): boolean => {
        const nextErrors: Record<string, string> = {};
        if (targetStep === 0) {
            if (!form.judul.trim()) nextErrors.judul = "Judul iklan harus diisi";
            if (!form.jenis) nextErrors.jenis = "Jenis anjing harus dipilih";
            if (!form.kontak.trim()) nextErrors.kontak = "Nomor kontak / WhatsApp harus diisi";
            if (!form.lokasi.trim()) nextErrors.lokasi = "Lokasi kota harus diisi";
        } else if (targetStep === 1) {
            if (!form.body.trim()) nextErrors.body = "Deskripsi iklan harus diisi";
            if (!imageFile && !form.gambar) nextErrors.gambar = "Foto anjing harus diunggah";
        } else if (targetStep === 3) {
            if (!form.rank) nextErrors.rank = "Silakan pilih salah satu paket iklan";
        } else if (targetStep === 4) {
            if (!form.payment_method) nextErrors.payment_method = "Pilih metode pembayaran";
            if (!proofFile) nextErrors.payment_proof_url = "Bukti transfer harus diunggah";
        }
        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleNext = () => {
        if (validateStep(step)) setStep((s) => Math.min(STEPS.length - 1, s + 1));
    };

    const handleDogImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        setErrors((prev) => {
            const next = { ...prev };
            delete next.gambar;
            return next;
        });
    };

    const handleProofFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setProofFile(file);
        setProofPreview(URL.createObjectURL(file));
        setErrors((prev) => {
            const next = { ...prev };
            delete next.payment_proof_url;
            return next;
        });
    };

    const updateDog = (index: number, field: keyof AnjingInfo, value: string) => {
        setForm((prev) => ({
            ...prev,
            anjing: prev.anjing.map((dog, i) => (i === index ? { ...dog, [field]: value } : dog)),
        }));
    };

    const addDog = () => {
        if (form.anjing.length >= 5) return;
        setForm((prev) => ({ ...prev, anjing: [...prev.anjing, { ...EMPTY_DOG }] }));
    };

    const removeDog = (index: number) => {
        if (form.anjing.length <= 1) return;
        setForm((prev) => ({ ...prev, anjing: prev.anjing.filter((_, i) => i !== index) }));
    };

    const handleCopyAccount = async () => {
        if (!paymentSettings.bank_account_number) return;
        try {
            await navigator.clipboard.writeText(paymentSettings.bank_account_number);
            setCopiedAccount(true);
            setTimeout(() => setCopiedAccount(false), 2000);
        } catch (err) {
            console.error("Clipboard copy failed:", err);
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!validateStep(4)) return;
        if (!user) {
            setSubmitError("Sesi login Anda berakhir. Silakan masuk kembali.");
            return;
        }
        if (!proofFile) return;

        try {
            setIsSubmitting(true);
            setSubmitError(null);

            const [imageUrl, proofPath] = await Promise.all([
                imageFile ? uploadIklanImage(imageFile) : Promise.resolve(form.gambar),
                uploadPaymentProof(proofFile, user.id),
            ]);

            await createIklan(
                { ...form, gambar: imageUrl, payment_proof_url: proofPath },
                user.id
            );

            alert("Iklan dan bukti pembayaran berhasil dikirim! Menunggu verifikasi admin.");
            onCreated?.();
            onClose();
        } catch (err) {
            console.error("Failed to submit iklan:", err);
            setSubmitError(
                err instanceof Error
                    ? err.message
                    : "Terjadi kesalahan saat memasang iklan. Silakan coba lagi."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedPkg = getPackageById(form.rank);

    const renderPackageGroup = (title: string, packages: readonly AdPackage[]) => (
        <div>
            <h4 className="mb-2.5 text-sm font-bold text-slate-700">{title}</h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {packages.map((pkg) => {
                    const selected = form.rank === pkg.id;
                    const isPremium = pkg.tier === "premium";
                    return (
                        <label
                            key={pkg.id}
                            className={`relative block cursor-pointer rounded-xl border-2 p-3.5 transition ${
                                selected
                                    ? "border-brand bg-brand-soft/60 shadow-sm"
                                    : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                        >
                            <input
                                type="radio"
                                name="rank"
                                value={pkg.id}
                                checked={selected}
                                onChange={() => updateField("rank", pkg.id)}
                                className="sr-only"
                            />
                            {pkg.badge && (
                                <span
                                    className={`absolute -top-2.5 -right-2 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                        pkg.badge === "POPULER"
                                            ? "bg-rose-500 text-white"
                                            : "bg-amber-400 text-amber-950"
                                    }`}
                                >
                                    {pkg.badge}
                                </span>
                            )}
                            {selected && (
                                <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                                    <Check className="h-3 w-3" />
                                </span>
                            )}
                            <span
                                className={`mb-2 inline-block rounded px-2 py-0.5 text-[10px] font-bold text-white ${
                                    isPremium ? "bg-brand" : "bg-slate-400"
                                }`}
                            >
                                {pkg.label}
                            </span>
                            <div className="text-base font-bold text-slate-800">
                                {formatIDR(pkg.price)}
                            </div>
                            <div className="text-xs text-slate-500">{pkg.subtitle}</div>
                        </label>
                    );
                })}
            </div>
        </div>
    );

    const inputClass =
        "w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15";

    const adminWaNumber = paymentSettings.admin_whatsapp
        ? formatWhatsAppNumber(paymentSettings.admin_whatsapp)
        : "";

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
            <form
                onSubmit={handleSubmit}
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">Pasang Iklan</h2>
                        <p className="text-xs text-slate-500">
                            Langkah {step + 1} dari {STEPS.length}: {STEPS[step]}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Stepper */}
                <div className="grid grid-cols-5 gap-2 border-b border-slate-100 bg-slate-50 px-6 py-3">
                    {STEPS.map((label, index) => (
                        <div key={label} className="flex flex-col gap-1">
                            <div
                                className={`h-1.5 rounded-full transition-colors ${
                                    index <= step ? "bg-brand" : "bg-slate-200"
                                }`}
                            />
                            <span
                                className={`truncate text-[10px] font-semibold sm:text-[11px] ${
                                    index <= step ? "text-brand" : "text-slate-400"
                                }`}
                            >
                                {index + 1}. {label}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Body */}
                <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                    {submitError && (
                        <div className="rounded-lg border-l-4 border-rose-500 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
                            {submitError}
                        </div>
                    )}

                    {step === 0 && (
                        <div className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Judul Iklan *
                                </label>
                                <input
                                    type="text"
                                    value={form.judul}
                                    onChange={(e) => updateField("judul", e.target.value)}
                                    placeholder="Contoh: Puppy Pomeranian Super Mini Stambum"
                                    className={inputClass}
                                />
                                {errors.judul && (
                                    <p className="mt-1 text-xs text-rose-500">{errors.judul}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Jenis Anjing *
                                    </label>
                                    <select
                                        value={form.jenis}
                                        onChange={(e) => updateField("jenis", e.target.value)}
                                        className={inputClass}
                                    >
                                        <option value="">Pilih jenis anjing...</option>
                                        {DOG_BREEDS.map((breed) => (
                                            <option key={breed} value={breed}>
                                                {breed}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.jenis && (
                                        <p className="mt-1 text-xs text-rose-500">{errors.jenis}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Kontak / WhatsApp *
                                    </label>
                                    <input
                                        type="tel"
                                        value={form.kontak}
                                        onChange={(e) => updateField("kontak", e.target.value)}
                                        placeholder="0812xxxxxxxx"
                                        className={inputClass}
                                    />
                                    {errors.kontak && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.kontak}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Lokasi Kota *
                                    </label>
                                    <input
                                        type="text"
                                        list="maipet-cities"
                                        value={form.lokasi}
                                        onChange={(e) => updateField("lokasi", e.target.value)}
                                        placeholder="Masukkan nama kota..."
                                        className={inputClass}
                                    />
                                    <datalist id="maipet-cities">
                                        {INDONESIAN_CITIES.map((city) => (
                                            <option key={city} value={city} />
                                        ))}
                                    </datalist>
                                    {errors.lokasi && (
                                        <p className="mt-1 text-xs text-rose-500">
                                            {errors.lokasi}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Harga (Rp){" "}
                                        <span className="font-normal text-slate-400">
                                            (opsional)
                                        </span>
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        step={50000}
                                        value={form.harga ?? ""}
                                        onChange={(e) =>
                                            updateField(
                                                "harga",
                                                e.target.value ? Number(e.target.value) : null
                                            )
                                        }
                                        placeholder="Kosongkan jika nego / via WA"
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div>
                                <span className="mb-2 block text-xs font-semibold text-slate-700">
                                    Kelengkapan &amp; Kesehatan
                                </span>
                                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                                    {HEALTH_FIELDS.map(({ key, label }) => (
                                        <label
                                            key={key}
                                            className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                                form[key]
                                                    ? "border-brand bg-brand-soft text-brand-dark"
                                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={form[key]}
                                                onChange={(e) => updateField(key, e.target.checked)}
                                                className="accent-brand"
                                            />
                                            {label}
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 1 && (
                        <div className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Deskripsi Iklan *
                                </label>
                                <textarea
                                    rows={5}
                                    value={form.body}
                                    onChange={(e) => updateField("body", e.target.value)}
                                    placeholder="Jelaskan karakter, kondisi kesehatan, harga, dan info pengiriman..."
                                    className={inputClass}
                                />
                                {errors.body && (
                                    <p className="mt-1 text-xs text-rose-500">{errors.body}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Foto Utama Anjing *
                                </label>
                                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-brand hover:bg-brand-soft/30">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            className="max-h-48 rounded-lg object-contain"
                                        />
                                    ) : (
                                        <>
                                            <Upload className="mb-2 h-7 w-7 text-slate-400" />
                                            <span className="text-sm font-medium text-slate-600">
                                                Klik untuk unggah foto
                                            </span>
                                            <span className="mt-0.5 text-xs text-slate-400">
                                                JPG, PNG, atau WebP
                                            </span>
                                        </>
                                    )}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleDogImageChange}
                                        className="sr-only"
                                    />
                                </label>
                                {errors.gambar && (
                                    <p className="mt-1 text-xs text-rose-500">{errors.gambar}</p>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <p className="text-xs text-slate-500">
                                    Opsional — tambahkan detail hingga 5 ekor anjing dalam iklan ini.
                                </p>
                                {form.anjing.length < 5 && (
                                    <button
                                        type="button"
                                        onClick={addDog}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand transition hover:bg-emerald-100"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Tambah Anjing
                                    </button>
                                )}
                            </div>

                            {form.anjing.map((dog, index) => (
                                <div
                                    key={index}
                                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                                >
                                    <div className="mb-2.5 flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-700">
                                            Anjing #{index + 1}
                                        </span>
                                        {form.anjing.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeDog(index)}
                                                className="cursor-pointer text-rose-500 hover:text-rose-700"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-slate-500">
                                                Tanggal Lahir
                                            </label>
                                            <input
                                                type="date"
                                                value={dog.dob}
                                                onChange={(e) =>
                                                    updateDog(index, "dob", e.target.value)
                                                }
                                                className={inputClass}
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-slate-500">
                                                Jenis Kelamin
                                            </label>
                                            <select
                                                value={dog.kelamin}
                                                onChange={(e) =>
                                                    updateDog(index, "kelamin", e.target.value)
                                                }
                                                className={inputClass}
                                            >
                                                <option value="">Pilih...</option>
                                                <option value="Jantan">Jantan</option>
                                                <option value="Betina">Betina</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-[11px] font-medium text-slate-500">
                                                Warna Bulu
                                            </label>
                                            <input
                                                type="text"
                                                value={dog.warna}
                                                onChange={(e) =>
                                                    updateDog(index, "warna", e.target.value)
                                                }
                                                placeholder="Contoh: Cokelat Putih"
                                                className={inputClass}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-5">
                            {errors.rank && (
                                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
                                    {errors.rank}
                                </p>
                            )}

                            {renderPackageGroup(
                                "Paket Premium",
                                AD_PACKAGES.filter((p) => p.tier === "premium")
                            )}
                            {renderPackageGroup(
                                "Paket Standar",
                                AD_PACKAGES.filter((p) => p.tier === "standard")
                            )}

                            <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                                <div className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-700">
                                    <Info className="h-4 w-4 text-brand" />
                                    Perbedaan Paket
                                </div>
                                <ul className="list-disc space-y-1 pl-5">
                                    <li>
                                        <strong>Premium:</strong> Tampil di urutan teratas dengan
                                        highlight khusus.
                                    </li>
                                    <li>
                                        <strong>Standar:</strong> Tampil normal berdasarkan tanggal
                                        tayang.
                                    </li>
                                    <li>
                                        Di langkah berikutnya, lakukan pembayaran via{" "}
                                        <strong>QRIS</strong> atau <strong>Transfer BCA</strong>{" "}
                                        lalu unggah bukti transfer.
                                    </li>
                                </ul>
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="space-y-4">
                            {/* Summary Banner */}
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-brand-soft px-4 py-3">
                                <div>
                                    <p className="text-xs font-medium text-brand-dark">
                                        Paket Dipilih
                                    </p>
                                    <p className="text-sm font-bold text-slate-800">
                                        {selectedPkg?.label ?? form.rank}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs font-medium text-brand-dark">
                                        Total Pembayaran
                                    </p>
                                    <p className="text-lg font-bold text-brand">
                                        {formatIDR(selectedPkg?.price ?? 0)}
                                    </p>
                                </div>
                            </div>

                            {/* Method Toggle */}
                            <div>
                                <span className="mb-2 block text-xs font-semibold text-slate-700">
                                    Pilih Metode Pembayaran *
                                </span>
                                <div className="grid grid-cols-2 gap-3">
                                    {(
                                        [
                                            {
                                                id: "QRIS" as PaymentMethod,
                                                label: "Scan QRIS",
                                                icon: QrCode,
                                            },
                                            {
                                                id: "BCA" as PaymentMethod,
                                                label: `Transfer ${paymentSettings.bank_name || "BCA"}`,
                                                icon: Landmark,
                                            },
                                        ] as const
                                    ).map(({ id, label, icon: Icon }) => {
                                        const active = form.payment_method === id;
                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                onClick={() => updateField("payment_method", id)}
                                                className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-semibold transition ${
                                                    active
                                                        ? "border-brand bg-brand-soft text-brand-dark"
                                                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                                                }`}
                                            >
                                                <Icon className="h-4 w-4" />
                                                <span>{label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {errors.payment_method && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.payment_method}
                                    </p>
                                )}
                            </div>

                            {/* Payment Details Box */}
                            {form.payment_method === "QRIS" ? (
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                                    {paymentSettings.qris_image_url ? (
                                        <>
                                            <img
                                                src={paymentSettings.qris_image_url}
                                                alt="QRIS MaiPet"
                                                className="mx-auto max-h-64 rounded-lg border border-slate-200 bg-white p-2 object-contain"
                                            />
                                            <a
                                                href={paymentSettings.qris_image_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                download="QRIS-MaiPet.png"
                                                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                                Buka / Unduh Gambar QRIS
                                            </a>
                                        </>
                                    ) : (
                                        <p className="py-6 text-sm text-slate-500">
                                            QRIS belum dikonfigurasi oleh admin. Silakan pilih
                                            Transfer {paymentSettings.bank_name || "BCA"} atau
                                            hubungi admin.
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                    {paymentSettings.bank_account_number ? (
                                        <div className="space-y-2">
                                            <div className="text-xs font-semibold text-slate-500">
                                                Bank {paymentSettings.bank_name || "BCA"}
                                            </div>
                                            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                                                <div>
                                                    <div className="font-mono text-base font-bold tracking-wide text-slate-800">
                                                        {paymentSettings.bank_account_number}
                                                    </div>
                                                    {paymentSettings.bank_account_name && (
                                                        <div className="text-xs text-slate-500">
                                                            a.n. {paymentSettings.bank_account_name}
                                                        </div>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleCopyAccount}
                                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-dark transition hover:bg-emerald-100"
                                                >
                                                    {copiedAccount ? (
                                                        <>
                                                            <Check className="h-3.5 w-3.5" />
                                                            Tersalin
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Copy className="h-3.5 w-3.5" />
                                                            Salin
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="py-4 text-center text-sm text-slate-500">
                                            Nomor rekening belum dikonfigurasi oleh admin.
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Instructions & Admin WA */}
                            {(paymentSettings.instructions || adminWaNumber) && (
                                <div className="flex flex-col gap-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="leading-relaxed">
                                        {paymentSettings.instructions}
                                    </p>
                                    {adminWaNumber && (
                                        <a
                                            href={`https://wa.me/${adminWaNumber}?text=${encodeURIComponent(
                                                `Halo Admin MaiPet, saya ingin konfirmasi pembayaran iklan "${form.judul || "-"}" (${selectedPkg?.label ?? form.rank}).`
                                            )}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#128C7E]"
                                        >
                                            <MessageCircle className="h-3.5 w-3.5" />
                                            Tanya Admin
                                        </a>
                                    )}
                                </div>
                            )}

                            {/* Payment Proof Upload */}
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Unggah Bukti Transfer / QRIS *
                                </label>
                                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center transition hover:border-brand hover:bg-brand-soft/30">
                                    {proofPreview ? (
                                        <img
                                            src={proofPreview}
                                            alt="Preview Bukti Pembayaran"
                                            className="max-h-44 rounded-lg object-contain"
                                        />
                                    ) : (
                                        <>
                                            <Upload className="mb-2 h-6 w-6 text-slate-400" />
                                            <span className="text-sm font-medium text-slate-600">
                                                Klik untuk unggah bukti transfer
                                            </span>
                                            <span className="mt-0.5 text-xs text-slate-400">
                                                Screenshot / foto struk pembayaran (JPG, PNG, WebP)
                                            </span>
                                        </>
                                    )}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleProofFileChange}
                                        className="sr-only"
                                    />
                                </label>
                                {errors.payment_proof_url && (
                                    <p className="mt-1 text-xs text-rose-500">
                                        {errors.payment_proof_url}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-6 py-3.5">
                    {step > 0 ? (
                        <button
                            type="button"
                            onClick={() => setStep((s) => s - 1)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-300"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Sebelumnya
                        </button>
                    ) : (
                        <div />
                    )}

                    {step < STEPS.length - 1 ? (
                        <button
                            type="button"
                            onClick={handleNext}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-dark"
                        >
                            Selanjutnya
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    ) : (
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
                        >
                            {isSubmitting ? "Mengirim..." : "Kirim Iklan & Bukti"}
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
}
