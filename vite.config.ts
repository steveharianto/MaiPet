import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
    base: "./",
    plugins: [
        react(),
        tailwindcss(),
        VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["MaiPet-Logo.png", "profile-default.png"],
            manifest: {
                name: "MaiPet — Marketplace Anjing Indonesia",
                short_name: "MaiPet",
                description: "Temukan dan pasang iklan anjing peliharaan di Indonesia.",
                theme_color: "#00bf8f",
                background_color: "#ffffff",
                display: "standalone",
                start_url: "./",
                scope: "./",
                icons: [
                    {
                        src: "pwa-192x192.png",
                        sizes: "192x192",
                        type: "image/png",
                    },
                    {
                        src: "pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png",
                    },
                    {
                        src: "pwa-512x512.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "maskable",
                    },
                ],
            },
            workbox: {
                maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
                globPatterns: ["**/*.{js,css,html,png,svg,ico,woff2}"],
            },
        }),
    ],
});
