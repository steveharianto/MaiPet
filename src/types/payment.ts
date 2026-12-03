export interface PaymentSettings {
    id: number;
    qris_image_url: string;
    bank_name: string;
    bank_account_number: string;
    bank_account_name: string;
    admin_whatsapp: string;
    instructions: string;
    updated_at?: string;
}

export type PaymentSettingsUpdate = Omit<PaymentSettings, "id" | "updated_at">;
