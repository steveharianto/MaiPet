export interface AnjingInfo {
    dob: string; // ISO date string (YYYY-MM-DD), empty if unspecified
    kelamin: "" | "Jantan" | "Betina";
    warna: string;
}

export type AdRank =
    | ""
    | "Priority1"
    | "Priority3"
    | "Priority6"
    | "Basic1"
    | "Basic3"
    | "Basic6";

export type IklanStatus = "Pending" | "Active" | "Rejected" | "Expired" | "Sold";

export type PaymentMethod = "QRIS" | "BCA";

export type PaymentStatus = "Unpaid" | "WaitingVerification" | "Verified" | "Rejected";

export interface Iklan {
    id: string;
    user_id?: string | null;
    judul: string;
    jenis: string;
    kontak: string;
    lokasi: string;
    harga?: number | null;
    microchip: boolean;
    obat_cacing: boolean;
    stambum: boolean;
    vaksin: boolean;
    rank: AdRank;
    anjing: AnjingInfo[];
    body: string;
    status: IklanStatus;
    gambar: string;
    payment_method?: PaymentMethod | null;
    payment_proof_url?: string;
    payment_status?: PaymentStatus;
    admin_note?: string;
    expires_at?: string | null;
    created_at?: string;
}

export type IklanFormData = Omit<
    Iklan,
    "id" | "user_id" | "status" | "payment_status" | "admin_note" | "expires_at" | "created_at"
> & {
    harga: number | null;
    payment_method: PaymentMethod;
    payment_proof_url: string;
};

export interface AdPackage {
    id: Exclude<AdRank, "">;
    tier: "premium" | "standard";
    label: string;
    durationMonths: number;
    price: number;
    subtitle: string;
    badge?: "POPULER" | "TERBAIK";
}
