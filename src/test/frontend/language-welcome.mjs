import assert from "node:assert/strict";

const saved = new Map();
globalThis.localStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
};
const buttons = ["en", "zh-CN"].map((value) => ({
    dataset: { language: value },
    addEventListener(_event, action) {
        this.choose = action;
    },
    focus() {},
}));
const root = {
    className: "",
    innerHTML: "",
    style: { setProperty() {} },
    querySelectorAll: () => buttons,
    querySelector: () => buttons[0],
    replaceChildren() {
        this.innerHTML = "";
    },
};
globalThis.document = {
    body: { nodeType: 0 },
    documentElement: {},
    getElementById: () => root,
    dispatchEvent() {},
};
const { hasLanguagePreference, language } =
    await import("../../main/resources/static/js/menu/I18n.js");
const { chooseInitialLanguage } =
    await import("../../main/resources/static/js/menu/LanguageWelcome.js");

assert.equal(hasLanguagePreference(), false);
const firstVisit = chooseInitialLanguage();
assert.ok(root.innerHTML.includes("English") && root.innerHTML.includes("汉语"));
buttons[0].choose();
await firstVisit;
assert.equal(language(), "en");
assert.equal(saved.get("mousecafe-language"), "en");
assert.equal(root.innerHTML, "");

root.innerHTML = "existing main menu";
await chooseInitialLanguage();
assert.equal(root.innerHTML, "existing main menu");

saved.set("mousecafe-language", "unsupported");
const invalidPreference = chooseInitialLanguage();
buttons[1].choose();
await invalidPreference;
assert.equal(language(), "zh-CN");
assert.equal(saved.get("mousecafe-language"), "zh-CN");
console.log(
    "PASS first visit language gate, bilingual buttons, saved preference, returning visitor bypass and invalid preference recovery",
);
