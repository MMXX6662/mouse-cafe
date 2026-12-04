import { ASSETS } from "../game/AssetConfig.js";
import { hasLanguagePreference, setLanguage } from "./I18n.js";

export async function chooseInitialLanguage() {
    if (hasLanguagePreference()) return;

    const root = document.getElementById("menu");
    root.className = "cafe-menu language-welcome";
    root.style.setProperty("--cafe-background", `url("${ASSETS.background.path}")`);
    root.innerHTML = `
        <div class="menu-atmosphere"></div>
        <section class="language-panel" aria-labelledby="language-title" data-no-i18n>
            <p class="eyebrow">MOUSECAFE</p>
            <h1 id="language-title"><span lang="zh-CN">选择语言</span><span lang="en">Choose your language</span></h1>
            <div class="language-options">
                <button type="button" class="wood-button" data-language="en" lang="en"><b>English</b></button>
                <button type="button" class="wood-button" data-language="zh-CN" lang="zh-CN"><b>汉语</b></button>
            </div>
            <p class="language-help"><span lang="zh-CN">以后可在设置中修改。</span><span lang="en">You can change this in Settings.</span></p>
        </section>
    `;

    await new Promise((resolve) => {
        for (const button of root.querySelectorAll("[data-language]")) {
            button.addEventListener(
                "click",
                () => {
                    setLanguage(button.dataset.language);
                    root.replaceChildren();
                    root.className = "";
                    resolve();
                },
                { once: true },
            );
        }
        root.querySelector("button").focus();
    });
}
