export const APP_VERSION = document.querySelector('meta[name="app-version"]')?.content || "unknown";
export const DATA_VERSION = "2";
export function safeSettings(value) {
    const s = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const volume = (v, fallback) =>
        typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
    return {
        sound: volume(s.sound, 0.25),
        music: volume(s.music, 0.2),
        effect: ["low", "standard", "high"].includes(s.effect) ? s.effect : "standard",
    };
}
export function migrateStorage() {
    try {
        if (localStorage.getItem("mouseCafeDataVersion") !== DATA_VERSION) {
            const raw = localStorage.getItem("mousecafe-settings");
            let parsed = {};
            try {
                parsed = JSON.parse(raw || "{}");
            } catch {}
            if (raw !== null && !localStorage.getItem("mousecafe-settings-backup-v1"))
                localStorage.setItem("mousecafe-settings-backup-v1", raw);
            localStorage.setItem("mousecafe-settings", JSON.stringify(safeSettings(parsed)));
            // Historical wallet/skin keys are preserved, never trusted over the server.
            localStorage.setItem("mouseCafeDataVersion", DATA_VERSION);
        }
    } catch {
        /* Privacy mode or full storage must not prevent login. */
    }
}
export async function cleanupLegacyCache() {
    try {
        if (localStorage.getItem("mouseCafeCacheVersion") === APP_VERSION) return;
        if ("serviceWorker" in navigator) {
            for (const r of await navigator.serviceWorker.getRegistrations()) {
                const worker = r.active || r.waiting || r.installing;
                if (!worker) continue;
                const url = new URL(worker.scriptURL);
                // Only known application-owned names. Do not unregister other localhost projects.
                if (
                    url.origin === location.origin &&
                    (/\/mousecafe[-/]sw\.js$/i.test(url.pathname) || url.pathname === "/cafe/sw.js")
                )
                    await r.unregister();
            }
        }
        if ("caches" in window) {
            for (const key of await caches.keys())
                if (/^mousecafe[-:]/i.test(key)) await caches.delete(key);
        }
        localStorage.setItem("mouseCafeCacheVersion", APP_VERSION);
    } catch {
        /* Storage is optional; HTTP responses also prohibit stale caching. */
    }
}
