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

export interface Iklan {
    id: string;
    user_id?: string | null;
    judul: string;
    jenis: string;
    kontak: string;
    lokasi: string;
    microchip: boolean;
    obat_cacing: boolean;
    stambum: boolean;
    vaksin: boolean;
    rank: AdRank;
    anjing: AnjingInfo[];
    body: string;
    status: IklanStatus;
    gambar: string;
    created_at?: string;
    // TBD: harga?: number;
    // TBD: expires_at?: string;
}

export type IklanFormData = Omit<Iklan, "id" | "user_id" | "status" | "created_at">;

export interface AdPackage {
    id: Exclude<AdRank, "">;
    tier: "premium" | "standard";
    label: string;
    durationMonths: number;
    price: number;
    subtitle: string;
    badge?: "POPULER" | "TERBAIK";
}
