import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    Eye,
    Loader2,
    Save,
    Settings,
    Shield,
    Trash2,
    Upload,
    X,
    XCircle,
} from "lucide-react";
import { formatIDR, getPackageById } from "../constants/masterData";
import {
    approveIklan,
    deleteIklan,
    fetchAllIklanAdmin,
    getPaymentProofSignedUrl,
    rejectIklan,
} from "../services/iklanService";
import {
    DEFAULT_PAYMENT_SETTINGS,
    fetchPaymentSettings,
    updatePaymentSettings,
    uploadQrisImage,
} from "../services/paymentSettingsService";
import type { Iklan, IklanStatus } from "../types/iklan";
import type { PaymentSettingsUpdate } from "../types/payment";

type AdminTab = "moderasi" | "payment";
type StatusFilter = "Pending" | "Active" | "Rejected" | "Expired" | "Semua";

function getEffectiveStatus(item: Iklan): IklanStatus {
    if (item.status === "Active" && item.expires_at && new Date(item.expires_at) <= new Date()) {
        return "Expired";
    }
    return item.status;
}

function formatDate(iso?: string | null): string {
    if (!iso) return "-";
    return new Date(iso).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export default function Admin() {
    const [tab, setTab] = useState<AdminTab>("moderasi");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("Pending");

    // Moderation state
    const [listings, setListings] = useState<Iklan[]>([]);
    const [loadingListings, setLoadingListings] = useState(true);
    const [listingsError, setListingsError] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    // Reject reason inline state
    const [rejectingId, setRejectingId] = useState<string | null>(null);
    const [rejectReason, setRejectReason] = useState("");

    // Payment proof preview modal state
    const [proofModalTitle, setProofModalTitle] = useState<string | null>(null);
    const [proofUrl, setProofUrl] = useState<string | null>(null);
    const [proofLoading, setProofLoading] = useState(false);
    const [proofError, setProofError] = useState<string | null>(null);

    // Payment settings state
    const [settingsForm, setSettingsForm] = useState<PaymentSettingsUpdate>({
        qris_image_url: DEFAULT_PAYMENT_SETTINGS.qris_image_url,
        bank_name: DEFAULT_PAYMENT_SETTINGS.bank_name,
        bank_account_number: DEFAULT_PAYMENT_SETTINGS.bank_account_number,
        bank_account_name: DEFAULT_PAYMENT_SETTINGS.bank_account_name,
        admin_whatsapp: DEFAULT_PAYMENT_SETTINGS.admin_whatsapp,
        instructions: DEFAULT_PAYMENT_SETTINGS.instructions,
    });
    const [qrisFile, setQrisFile] = useState<File | null>(null);
    const [qrisPreview, setQrisPreview] = useState<string>("");
    const [savingSettings, setSavingSettings] = useState(false);
    const [settingsBanner, setSettingsBanner] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    useEffect(() => {
        let active = true;

        fetchAllIklanAdmin()
            .then((data) => {
                if (!active) return;
                setListings(data);
                setListingsError(null);
            })
            .catch((err) => {
                if (!active) return;
                console.error("Failed to fetch admin listings:", err);
                setListingsError(
                    err instanceof Error ? err.message : "Gagal memuat daftar iklan."
                );
            })
            .finally(() => {
                if (active) setLoadingListings(false);
            });

        fetchPaymentSettings()
            .then((data) => {
                if (!active) return;
                setSettingsForm({
                    qris_image_url: data.qris_image_url,
                    bank_name: data.bank_name || "BCA",
                    bank_account_number: data.bank_account_number,
                    bank_account_name: data.bank_account_name,
                    admin_whatsapp: data.admin_whatsapp,
                    instructions: data.instructions,
                });
                setQrisPreview(data.qris_image_url);
            })
            .catch((err) => {
                console.error("Failed to fetch payment settings:", err);
            });

        return () => {
            active = false;
        };
    }, []);

    const statusCounts = useMemo(() => {
        const counts: Record<StatusFilter, number> = {
            Pending: 0,
            Active: 0,
            Rejected: 0,
            Expired: 0,
            Semua: listings.length,
        };
        for (const item of listings) {
            const eff = getEffectiveStatus(item);
            if (eff === "Pending") counts.Pending += 1;
            else if (eff === "Active") counts.Active += 1;
            else if (eff === "Rejected") counts.Rejected += 1;
            else if (eff === "Expired") counts.Expired += 1;
        }
        return counts;
    }, [listings]);

    const filteredListings = useMemo(() => {
        if (statusFilter === "Semua") return listings;
        return listings.filter((item) => getEffectiveStatus(item) === statusFilter);
    }, [listings, statusFilter]);

    const handleApprove = async (item: Iklan) => {
        try {
            setBusyId(item.id);
            const updated = await approveIklan(item);
            setListings((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
        } catch (err) {
            alert(err instanceof Error ? err.message : "Gagal menyetujui iklan.");
        } finally {
            setBusyId(null);
        }
    };

    const handleConfirmReject = async (id: string) => {
        try {
            setBusyId(id);
            const updated = await rejectIklan(id, rejectReason || "Bukti pembayaran tidak valid.");
            setListings((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
            setRejectingId(null);
            setRejectReason("");
        } catch (err) {
            alert(err instanceof Error ? err.message : "Gagal menolak iklan.");
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Yakin ingin menghapus iklan ini secara permanen?")) return;
        try {
            setBusyId(id);
            await deleteIklan(id);
            setListings((prev) => prev.filter((row) => row.id !== id));
        } catch (err) {
            alert(err instanceof Error ? err.message : "Gagal menghapus iklan.");
        } finally {
            setBusyId(null);
        }
    };

    const openProofModal = async (item: Iklan) => {
        setProofModalTitle(item.judul);
        setProofUrl(null);
        setProofError(null);
        setProofLoading(true);
        try {
            const url = await getPaymentProofSignedUrl(item.payment_proof_url ?? "");
            setProofUrl(url);
        } catch (err) {
            setProofError(err instanceof Error ? err.message : "Gagal memuat bukti pembayaran.");
        } finally {
            setProofLoading(false);
        }
    };

    const closeProofModal = () => {
        setProofModalTitle(null);
        setProofUrl(null);
        setProofError(null);
    };

    const handleQrisFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setQrisFile(file);
        setQrisPreview(URL.createObjectURL(file));
        setSettingsBanner(null);
    };

    const handleSaveSettings = async (e: FormEvent) => {
        e.preventDefault();
        try {
            setSavingSettings(true);
            setSettingsBanner(null);

            const qrisUrl = qrisFile
                ? await uploadQrisImage(qrisFile)
                : settingsForm.qris_image_url;

            const saved = await updatePaymentSettings({
                ...settingsForm,
                qris_image_url: qrisUrl,
            });

            setSettingsForm({
                qris_image_url: saved.qris_image_url,
                bank_name: saved.bank_name,
                bank_account_number: saved.bank_account_number,
                bank_account_name: saved.bank_account_name,
                admin_whatsapp: saved.admin_whatsapp,
                instructions: saved.instructions,
            });
            setQrisPreview(saved.qris_image_url);
            setQrisFile(null);
            setSettingsBanner({
                type: "success",
                text: "Pengaturan pembayaran berhasil disimpan!",
            });
        } catch (err) {
            setSettingsBanner({
                type: "error",
                text:
                    err instanceof Error
                        ? err.message
                        : "Gagal menyimpan pengaturan pembayaran.",
            });
        } finally {
            setSavingSettings(false);
        }
    };

    const inputClass =
        "w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15";

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Top Bar */}
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3 shadow-2xs sm:px-6">
                <div className="mx-auto flex max-w-6xl items-center justify-between">
                    <div className="flex items-center gap-3">
                        <img src="MaiPet-Logo.png" alt="MaiPet" className="h-8 w-8 object-contain" />
                        <div>
                            <div className="flex items-center gap-1.5">
                                <Shield className="h-4 w-4 text-brand" />
                                <h1 className="text-base font-bold text-slate-800 sm:text-lg">
                                    Admin Panel
                                </h1>
                            </div>
                            <p className="hidden text-xs text-slate-500 sm:block">
                                Moderasi iklan &amp; konfigurasi QRIS / Rekening BCA
                            </p>
                        </div>
                    </div>

                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali ke Beranda
                    </Link>
                </div>
            </header>

            <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
                {/* Tabs */}
                <div className="mb-6 flex gap-2 border-b border-slate-200">
                    <button
                        type="button"
                        onClick={() => setTab("moderasi")}
                        className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                            tab === "moderasi"
                                ? "border-brand text-brand"
                                : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                    >
                        <span>Moderasi Iklan</span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                            {statusCounts.Pending}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setTab("payment")}
                        className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                            tab === "payment"
                                ? "border-brand text-brand"
                                : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                    >
                        <Settings className="h-4 w-4" />
                        <span>Pengaturan Pembayaran</span>
                    </button>
                </div>

                {tab === "moderasi" && (
                    <section>
                        {/* Status Filter Pills */}
                        <div className="mb-5 flex flex-wrap gap-2">
                            {(["Pending", "Active", "Rejected", "Expired", "Semua"] as StatusFilter[]).map(
                                (status) => {
                                    const active = statusFilter === status;
                                    return (
                                        <button
                                            key={status}
                                            type="button"
                                            onClick={() => setStatusFilter(status)}
                                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                                                active
                                                    ? "border-brand bg-brand text-white"
                                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                            }`}
                                        >
                                            <span>{status}</span>
                                            <span
                                                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                                                    active
                                                        ? "bg-white/20 text-white"
                                                        : "bg-slate-100 text-slate-600"
                                                }`}
                                            >
                                                {statusCounts[status]}
                                            </span>
                                        </button>
                                    );
                                }
                            )}
                        </div>

                        {listingsError && (
                            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                                {listingsError}
                            </div>
                        )}

                        {loadingListings ? (
                            <div className="flex items-center justify-center py-16 text-slate-500">
                                <Loader2 className="mr-2 h-5 w-5 animate-spin text-brand" />
                                Memuat daftar iklan...
                            </div>
                        ) : filteredListings.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
                                Tidak ada iklan dengan status <strong>{statusFilter}</strong>.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {filteredListings.map((item) => {
                                    const effStatus = getEffectiveStatus(item);
                                    const pkg = getPackageById(item.rank);
                                    const isBusy = busyId === item.id;

                                    return (
                                        <article
                                            key={item.id}
                                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                                        >
                                            <div className="flex flex-col gap-4 sm:flex-row">
                                                <img
                                                    src={item.gambar || "MaiPet-Logo.png"}
                                                    alt={item.judul}
                                                    className="h-32 w-full shrink-0 rounded-xl bg-slate-100 object-cover sm:w-36"
                                                />

                                                <div className="flex flex-1 flex-col gap-2">
                                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                                        <div>
                                                            <h3 className="text-base font-bold text-slate-800">
                                                                {item.judul}
                                                            </h3>
                                                            <p className="text-xs text-slate-500">
                                                                {item.jenis} • {item.lokasi} • Kontak:{" "}
                                                                <span className="font-semibold text-slate-700">
                                                                    {item.kontak}
                                                                </span>
                                                            </p>
                                                        </div>

                                                        <div className="flex flex-wrap gap-1.5">
                                                            <span
                                                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                                                    effStatus === "Active"
                                                                        ? "bg-emerald-100 text-emerald-800"
                                                                        : effStatus === "Pending"
                                                                          ? "bg-amber-100 text-amber-800"
                                                                          : effStatus === "Rejected"
                                                                            ? "bg-rose-100 text-rose-800"
                                                                            : "bg-slate-200 text-slate-700"
                                                                }`}
                                                            >
                                                                {effStatus}
                                                            </span>
                                                            {item.payment_status && (
                                                                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                                                                    Pay: {item.payment_status}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 sm:grid-cols-4">
                                                        <div>
                                                            <span className="block text-[10px] text-slate-400">
                                                                Harga Jual
                                                            </span>
                                                            <span className="font-semibold text-slate-800">
                                                                {item.harga
                                                                    ? formatIDR(item.harga)
                                                                    : "Hubungi Penjual"}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <span className="block text-[10px] text-slate-400">
                                                                Paket Iklan
                                                            </span>
                                                            <span className="font-semibold text-brand">
                                                                {pkg
                                                                    ? `${pkg.label} (${formatIDR(pkg.price)})`
                                                                    : item.rank}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <span className="block text-[10px] text-slate-400">
                                                                Metode Bayar
                                                            </span>
                                                            <span className="font-semibold text-slate-800">
                                                                {item.payment_method || "-"}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <span className="block text-[10px] text-slate-400">
                                                                Masuk / Berakhir
                                                            </span>
                                                            <span className="font-semibold text-slate-800">
                                                                {formatDate(item.created_at)} /{" "}
                                                                {formatDate(item.expires_at)}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {item.admin_note && (
                                                        <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
                                                            <strong>Catatan Admin:</strong>{" "}
                                                            {item.admin_note}
                                                        </p>
                                                    )}

                                                    {/* Actions */}
                                                    <div className="mt-1 flex flex-wrap items-center gap-2">
                                                        {item.payment_proof_url && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openProofModal(item)}
                                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                            >
                                                                <Eye className="h-3.5 w-3.5" />
                                                                Lihat Bukti Bayar
                                                            </button>
                                                        )}

                                                        {effStatus !== "Active" && (
                                                            <button
                                                                type="button"
                                                                disabled={isBusy}
                                                                onClick={() => handleApprove(item)}
                                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
                                                            >
                                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                                Setujui &amp; Tayangkan
                                                            </button>
                                                        )}

                                                        {effStatus !== "Rejected" && (
                                                            <button
                                                                type="button"
                                                                disabled={isBusy}
                                                                onClick={() => {
                                                                    setRejectingId(
                                                                        rejectingId === item.id
                                                                            ? null
                                                                            : item.id
                                                                    );
                                                                    setRejectReason(
                                                                        item.admin_note || ""
                                                                    );
                                                                }}
                                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
                                                            >
                                                                <XCircle className="h-3.5 w-3.5" />
                                                                Tolak
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() => handleDelete(item.id)}
                                                            className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                            Hapus
                                                        </button>
                                                    </div>

                                                    {rejectingId === item.id && (
                                                        <div className="mt-2 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 sm:flex-row">
                                                            <input
                                                                type="text"
                                                                value={rejectReason}
                                                                onChange={(e) =>
                                                                    setRejectReason(e.target.value)
                                                                }
                                                                placeholder="Alasan penolakan (mis. nominal transfer kurang)..."
                                                                className={inputClass}
                                                            />
                                                            <button
                                                                type="button"
                                                                disabled={isBusy}
                                                                onClick={() =>
                                                                    handleConfirmReject(item.id)
                                                                }
                                                                className="shrink-0 cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
                                                            >
                                                                Konfirmasi Tolak
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                )}

                {tab === "payment" && (
                    <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                        <h2 className="mb-1 text-base font-bold text-slate-800">
                            Konfigurasi QRIS &amp; Rekening Bank
                        </h2>
                        <p className="mb-5 text-xs text-slate-500">
                            Informasi ini langsung ditampilkan kepada penjual pada Langkah 5
                            (Pembayaran) di modal Pasang Iklan.
                        </p>

                        {settingsBanner && (
                            <div
                                className={`mb-4 rounded-lg border-l-4 px-4 py-2.5 text-sm ${
                                    settingsBanner.type === "success"
                                        ? "border-brand bg-brand-soft text-brand-dark"
                                        : "border-rose-500 bg-rose-50 text-rose-700"
                                }`}
                            >
                                {settingsBanner.text}
                            </div>
                        )}

                        <form onSubmit={handleSaveSettings} className="space-y-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                                    Gambar QRIS
                                </label>
                                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                                    <div className="flex h-40 w-40 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                                        {qrisPreview ? (
                                            <img
                                                src={qrisPreview}
                                                alt="Preview QRIS"
                                                className="h-full w-full object-contain"
                                            />
                                        ) : (
                                            <span className="text-center text-xs text-slate-400">
                                                Belum ada QRIS
                                            </span>
                                        )}
                                    </div>
                                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
                                        <Upload className="h-4 w-4 text-brand" />
                                        <span>{qrisPreview ? "Ganti Gambar QRIS" : "Unggah QRIS"}</span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleQrisFileChange}
                                            className="sr-only"
                                        />
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Nama Bank
                                    </label>
                                    <input
                                        type="text"
                                        value={settingsForm.bank_name}
                                        onChange={(e) =>
                                            setSettingsForm((p) => ({
                                                ...p,
                                                bank_name: e.target.value,
                                            }))
                                        }
                                        placeholder="BCA"
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Nomor Rekening
                                    </label>
                                    <input
                                        type="text"
                                        value={settingsForm.bank_account_number}
                                        onChange={(e) =>
                                            setSettingsForm((p) => ({
                                                ...p,
                                                bank_account_number: e.target.value,
                                            }))
                                        }
                                        placeholder="1234567890"
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Nama Pemilik Rekening (a.n.)
                                    </label>
                                    <input
                                        type="text"
                                        value={settingsForm.bank_account_name}
                                        onChange={(e) =>
                                            setSettingsForm((p) => ({
                                                ...p,
                                                bank_account_name: e.target.value,
                                            }))
                                        }
                                        placeholder="Steven Harianto"
                                        className={inputClass}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        WhatsApp Admin{" "}
                                        <span className="font-normal text-slate-400">
                                            (opsional)
                                        </span>
                                    </label>
                                    <input
                                        type="tel"
                                        value={settingsForm.admin_whatsapp}
                                        onChange={(e) =>
                                            setSettingsForm((p) => ({
                                                ...p,
                                                admin_whatsapp: e.target.value,
                                            }))
                                        }
                                        placeholder="0812xxxxxxxx"
                                        className={inputClass}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Instruksi Pembayaran
                                </label>
                                <textarea
                                    rows={3}
                                    value={settingsForm.instructions}
                                    onChange={(e) =>
                                        setSettingsForm((p) => ({
                                            ...p,
                                            instructions: e.target.value,
                                        }))
                                    }
                                    className={inputClass}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={savingSettings}
                                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
                            >
                                <Save className="h-4 w-4" />
                                {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
                            </button>
                        </form>
                    </section>
                )}
            </main>

            {/* Payment Proof Modal */}
            {proofModalTitle && (
                <div
                    onClick={closeProofModal}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                            <h3 className="truncate pr-4 text-sm font-bold text-slate-800">
                                Bukti Pembayaran — {proofModalTitle}
                            </h3>
                            <button
                                type="button"
                                onClick={closeProofModal}
                                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="flex min-h-64 items-center justify-center bg-slate-50 p-5">
                            {proofLoading ? (
                                <Loader2 className="h-7 w-7 animate-spin text-brand" />
                            ) : proofError ? (
                                <p className="text-sm text-rose-600">{proofError}</p>
                            ) : proofUrl ? (
                                <a href={proofUrl} target="_blank" rel="noopener noreferrer">
                                    <img
                                        src={proofUrl}
                                        alt="Bukti Pembayaran"
                                        className="max-h-[70vh] rounded-lg object-contain shadow-xs"
                                    />
                                </a>
                            ) : null}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
