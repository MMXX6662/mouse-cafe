import { migrateStorage, cleanupLegacyCache } from "./StorageMigration.js";
import { initLanguage } from "./I18n.js";
import { chooseInitialLanguage } from "./LanguageWelcome.js";
try {
    const status = document.getElementById("startup-status");
    if (status) status.hidden = true;
    await chooseInitialLanguage();
    initLanguage();
    migrateStorage();
    if (status) status.hidden = false;
    await cleanupLegacyCache();
    await import("./MenuApp.js");
    document.getElementById("startup-status")?.remove();
} catch (error) {
    const status = document.getElementById("startup-status");
    if (status) {
        status.hidden = false;
        status.textContent =
            "游戏启动失败：" + error.message + "。请确认服务已启动，然后刷新页面重试。";
    }
}
