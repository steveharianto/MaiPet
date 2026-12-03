import { getPackageById } from "../constants/masterData";
import { supabase } from "../lib/supabase";
import type { Iklan, IklanFormData } from "../types/iklan";

const TABLE = "iklan";
const STORAGE_BUCKET = "iklan-images";
const PROOF_BUCKET = "payment-proofs";

function requireSupabase() {
    if (!supabase) {
        throw new Error(
            "Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env."
        );
    }
    return supabase;
}

export async function fetchActiveIklan(): Promise<Iklan[]> {
    if (!supabase) return [];

    const { data, error } = await supabase
        .from(TABLE)
        .select("*")
        .eq("status", "Active")
        .order("created_at", { ascending: false });

    if (error) throw error;

    const now = new Date();
    const listings = ((data ?? []) as Iklan[]).filter(
        (item) => !item.expires_at || new Date(item.expires_at) > now
    );

    // Keep Priority/Premium ads above Standard ads while preserving recency order
    return listings.sort((a, b) => {
        const aPriority = a.rank.startsWith("Priority") ? 1 : 0;
        const bPriority = b.rank.startsWith("Priority") ? 1 : 0;
        return bPriority - aPriority;
    });
}

export async function uploadIklanImage(file: File): Promise<string> {
    const client = requireSupabase();
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await client.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

    if (uploadError) throw uploadError;

    const { data } = client.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
    return data.publicUrl;
}

export async function uploadPaymentProof(file: File, userId: string): Promise<string> {
    const client = requireSupabase();
    if (!userId) {
        throw new Error("Anda harus login untuk mengunggah bukti pembayaran.");
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${userId}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await client.storage
        .from(PROOF_BUCKET)
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

    if (uploadError) throw uploadError;
    return filePath;
}

export async function getPaymentProofSignedUrl(path: string): Promise<string> {
    if (!path) {
        throw new Error("Bukti pembayaran belum tersedia.");
    }
    if (path.startsWith("http://") || path.startsWith("https://")) {
        return path;
    }

    const client = requireSupabase();
    const { data, error } = await client.storage.from(PROOF_BUCKET).createSignedUrl(path, 3600);
    if (error) throw error;
    return data.signedUrl;
}

export async function createIklan(form: IklanFormData, userId: string): Promise<Iklan> {
    const client = requireSupabase();
    if (!userId) {
        throw new Error("Anda harus login sebelum memasang iklan.");
    }

    const payload = {
        ...form,
        user_id: userId,
        status: "Pending" as const,
        payment_status: "WaitingVerification" as const,
    };

    const { data, error } = await client.from(TABLE).insert(payload).select().single();
    if (error) throw error;

    return data as Iklan;
}

export async function fetchAllIklanAdmin(): Promise<Iklan[]> {
    const client = requireSupabase();

    const { data, error } = await client
        .from(TABLE)
        .select("*")
        .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []) as Iklan[];
}

export async function approveIklan(iklan: Iklan): Promise<Iklan> {
    const client = requireSupabase();
    const durationMonths = getPackageById(iklan.rank)?.durationMonths ?? 1;
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

    const { data, error } = await client
        .from(TABLE)
        .update({
            status: "Active",
            payment_status: "Verified",
            admin_note: "",
            expires_at: expiresAt.toISOString(),
        })
        .eq("id", iklan.id)
        .select()
        .single();

    if (error) throw error;
    return data as Iklan;
}

export async function rejectIklan(id: string, adminNote: string): Promise<Iklan> {
    const client = requireSupabase();

    const { data, error } = await client
        .from(TABLE)
        .update({
            status: "Rejected",
            payment_status: "Rejected",
            admin_note: adminNote.trim(),
        })
        .eq("id", id)
        .select()
        .single();

    if (error) throw error;
    return data as Iklan;
}

export async function deleteIklan(id: string): Promise<void> {
    const client = requireSupabase();

    const { error } = await client.from(TABLE).delete().eq("id", id);
    if (error) throw error;
}

// TBD: fetchUserIklan(userId) — "Iklan Saya" dashboard to manage/edit/delete/mark sold
