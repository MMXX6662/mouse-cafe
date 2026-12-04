import { APP_VERSION } from "./StorageMigration.js";
import { language, t } from "./I18n.js";
import { ASSETS } from "../game/AssetConfig.js";

const escapeHtml = (value) =>
    String(value ?? "").replace(
        /[&<>"']/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

/** Presentation layer; persistence and authentication are supplied by the application. */
export class MenuView {
    constructor(root, actions = {}) {
        this.root = root;
        this.actions = actions;
        this.user = null;
        root.className = "cafe-menu";
        root.style.setProperty("--cafe-background", `url("${ASSETS.background.path}")`);
        this.mouse = ASSETS.playerAnimations.HOLD_IDLE.frames[0].path;
        this.home();
    }
    frame(content, { back = true, wide = false } = {}) {
        this.root.classList.remove("world-map-screen");
        this.root.innerHTML = `<div class="menu-atmosphere"></div><header class="menu-top"><a href="#" class="small-brand" data-action="home">MOUSECAFE <span>鼠鼠咖啡厅</span></a><span class="account-badge">${this.user ? "店主 · <span data-no-i18n>" + escapeHtml(this.user.username) + "</span>" : "未登录"}</span></header><section class="menu-content ${wide ? "wide" : ""}">${content}</section><footer class="menu-footer"><span>鼠鼠咖啡厅</span><span>MouseCafe v${APP_VERSION} · ${back ? '<button class="text-button" data-action="home">返回主菜单</button>' : ""}</span></footer>`;
        this.root.querySelectorAll('[data-action="home"]').forEach(
            (el) =>
                (el.onclick = (e) => {
                    e.preventDefault();
                    this.home();
                }),
        );
    }
    home() {
        const button = (action, title) =>
            `<button class="wood-button" data-action="${action}"><b>${title}</b></button>`;
        this.frame(
            `<div class="title-sign"><span class="sign-pin left"></span><span class="sign-pin right"></span><h1>${language() === "en" ? "<span>Mouse</span><span>Café</span>" : "<span>鼠</span><span>鼠</span><span>咖</span><span>啡</span><span>厅</span>"}</h1><p class="sign-subtitle"><i></i> MOUSECAFE <i></i></p></div><nav class="main-actions">${this.user ? button("enter", "开始游戏") : button("login", "登录") + button("register", "创建用户")}${button("shop", "商店")}${button("settings", "设置")}</nav>${this.user ? '<button class="logout-link text-button" data-action="logout">退出登录</button>' : ""}`,
            { back: false, wide: true },
        );
        this.bind("enter", () => this.actions.enter?.());
        this.bind("login", () => (this.user ? this.actions.enter?.() : this.auth(false)));
        this.bind("register", () => this.auth(true));
        this.bind("shop", () => this.shop());
        this.bind("settings", () => this.settings());
        this.bind("logout", () => this.actions.logout?.());
    }
    bind(action, fn) {
        const el = this.root.querySelector(`[data-action="${action}"]`);
        if (el) el.onclick = fn;
    }
    auth(register = false) {
        this.frame(
            `<div class="auth-layout"><article class="paper-panel auth-panel"><p class="eyebrow">${register ? "REGISTER" : "LOGIN"}</p><h2>${register ? "创建用户" : "登录"}</h2><p class="muted">${register ? "创建成功后返回主菜单。" : "登录后返回主菜单。"}</p><form novalidate><label for="username">用户名</label><input id="username" name="username" autocomplete="username" maxlength="24" placeholder="输入用户名"><p class="field-error" id="username-error" aria-live="polite"></p><label for="password">密码</label><div class="password-field"><input id="password" name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" maxlength="72" placeholder="${register ? "至少 8 个字符" : "输入密码"}"><button type="button" class="reveal" aria-label="显示密码">显示</button></div><p class="field-error" id="password-error" aria-live="polite"></p>${register ? '<label for="confirm">确认密码</label><input id="confirm" name="confirm" type="password" autocomplete="new-password" maxlength="72" placeholder="再次输入密码"><p class="field-error" id="confirm-error" aria-live="polite"></p>' : ""}<p class="form-error" role="alert"></p><button type="submit" class="primary-button">${register ? "创建用户" : "登录"} <span>→</span></button></form><p class="auth-switch">${register ? "已有账户？" : "没有账户？"} <button class="text-button" id="switch-auth">${register ? "去登录" : "创建用户"}</button></p><p class="fine-print">${register ? "用户名 3–24 个字母、数字、下划线或汉字，英文不区分大小写。<br>" : ""}本版暂不支持找回密码，请妥善记住你的密码。</p></article><aside class="welcome-aside"><span class="little-badge">MOUSECAFE</span><img src="${this.mouse}" alt="端着咖啡等待的鼠鼠"><div class="welcome-note"><h3>鼠鼠咖啡厅</h3><p></p></div></aside></div>`,
        );
        const form = this.root.querySelector("form");
        this.root.querySelector("#switch-auth").onclick = () => this.auth(!register);
        this.root.querySelector(".reveal").onclick = (e) => {
            const input = form.elements.password;
            input.type = input.type === "password" ? "text" : "password";
            if (form.elements.confirm) form.elements.confirm.type = input.type;
            e.currentTarget.textContent = input.type === "password" ? "显示" : "隐藏";
            e.currentTarget.setAttribute(
                "aria-label",
                input.type === "password" ? "显示密码" : "隐藏密码",
            );
        };
        form.onsubmit = async (e) => {
            e.preventDefault();
            this.root
                .querySelectorAll(".field-error,.form-error")
                .forEach((el) => (el.textContent = ""));
            const username = form.elements.username.value.trim(),
                password = form.elements.password.value;
            let valid = true;
            const error = (field, text) => {
                const el = this.root.querySelector("#" + field + "-error");
                el.textContent = text;
                valid = false;
            };
            if (!username) error("username", "请填写用户名");
            else if (register && !/^[\p{L}\p{N}_]{3,24}$/u.test(username))
                error("username", "请输入 3–24 个字母、数字、下划线或汉字");
            if (!password) error("password", "请填写密码");
            else if (
                register &&
                (password.length < 8 || new TextEncoder().encode(password).length > 72)
            )
                error("password", "密码至少 8 个字符，且不超过 72 个 UTF-8 字节");
            if (register && password !== form.elements.confirm.value)
                error("confirm", "两次输入的密码不一致");
            if (!valid) return;
            const submit = form.querySelector('[type="submit"]');
            submit.disabled = true;
            try {
                await this.actions[register ? "register" : "login"]?.({
                    username,
                    password,
                    confirmPassword: form.elements.confirm?.value,
                });
            } catch (err) {
                const target =
                    this.root.querySelector("#" + err.field + "-error") ||
                    this.root.querySelector(".form-error");
                if (target) target.textContent = err.message;
            } finally {
                submit.disabled = false;
            }
        };
    }
    modal(html, onSubmit) {
        const dialog = document.createElement("dialog");
        dialog.className = "menu-dialog paper-panel";
        dialog.innerHTML = html;
        document.body.append(dialog);
        dialog.querySelector("[data-cancel]").onclick = () => dialog.close();
        dialog.onclose = () => dialog.remove();
        dialog.showModal();
        dialog.querySelector("form").onsubmit = async (e) => {
            e.preventDefault();
            const button = dialog.querySelector('[type="submit"]');
            button.disabled = true;
            try {
                await onSubmit(e.currentTarget);
                dialog.close();
            } catch (err) {
                dialog.querySelector(".form-error").textContent = err.message;
            } finally {
                button.disabled = false;
            }
        };
    }
    shop() {
        this.actions.shop?.();
    }
    settings() {
        this.actions.settings?.();
    }
}
