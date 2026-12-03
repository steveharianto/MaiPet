import { supabase } from "../lib/supabase";
import type { Iklan, IklanFormData } from "../types/iklan";

const TABLE = "iklan";
const STORAGE_BUCKET = "iklan-images";

function requireSupabase() {
    if (!supabase) {
        throw new Error("Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env.");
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

    const listings = (data ?? []) as Iklan[];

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

export async function createIklan(form: IklanFormData, userId?: string | null): Promise<Iklan> {
    const client = requireSupabase();

    // TBD: Integrate payment gateway (Midtrans/Xendit) before creating or activating paid listings
    // TBD: Add admin moderation panel to approve Pending -> Active listings
    const payload = {
        ...form,
        user_id: userId ?? null,
        status: "Pending" as const,
    };

    const { data, error } = await client.from(TABLE).insert(payload).select().single();
    if (error) throw error;

    return data as Iklan;
}

// TBD: fetchUserIklan(userId) — "Iklan Saya" dashboard to manage/edit/delete/mark sold
// TBD: updateIklanStatus(id, status) — Admin approval & automated package expiration
