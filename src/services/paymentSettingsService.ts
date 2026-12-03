import { supabase } from "../lib/supabase";
import type { PaymentSettings, PaymentSettingsUpdate } from "../types/payment";

const TABLE = "payment_settings";
const ASSET_BUCKET = "site-assets";

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
    id: 1,
    qris_image_url: "",
    bank_name: "BCA",
    bank_account_number: "",
    bank_account_name: "",
    admin_whatsapp: "",
    instructions: "Transfer sesuai nominal paket, lalu unggah bukti pembayaran di bawah ini.",
};

function requireSupabase() {
    if (!supabase) {
        throw new Error(
            "Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env."
        );
    }
    return supabase;
}

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
    if (!supabase) return DEFAULT_PAYMENT_SETTINGS;

    const { data, error } = await supabase
        .from(TABLE)
        .select("*")
        .eq("id", 1)
        .maybeSingle();

    if (error) throw error;
    return (data as PaymentSettings | null) ?? DEFAULT_PAYMENT_SETTINGS;
}

export async function updatePaymentSettings(
    values: PaymentSettingsUpdate
): Promise<PaymentSettings> {
    const client = requireSupabase();
    const payload = {
        id: 1,
        ...values,
        updated_at: new Date().toISOString(),
    };

    const { data, error } = await client
        .from(TABLE)
        .upsert(payload, { onConflict: "id" })
        .select()
        .single();

    if (error) throw error;
    return data as PaymentSettings;
}

export async function uploadQrisImage(file: File): Promise<string> {
    const client = requireSupabase();
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const filePath = `qris-${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await client.storage
        .from(ASSET_BUCKET)
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

    if (uploadError) throw uploadError;

    const { data } = client.storage.from(ASSET_BUCKET).getPublicUrl(filePath);
    return data.publicUrl;
}
