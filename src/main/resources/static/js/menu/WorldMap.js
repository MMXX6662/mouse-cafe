import { t } from "./I18n.js";
export class WorldMap {
    constructor(app) {
        this.app = app;
    }
    async show() {
        const a = this.app;
        if (!a.user) {
            a.loginPrompt();
            return;
        }
        try {
            await a.pauseServer();
            this.state = await a.api.get("/api/branches");
            a.menuScreen();
            document.getElementById("settlement").close();
            this.render();
        } catch (e) {
            a.message("无法打开世界地图", e.message);
        }
    }
    render() {
        const a = this.app,
            s = this.state;
        a.view.frame(
            '<div class="map-heading"><h2>世界地图</h2><p><span>金币</span>：' +
                s.coins +
                '</p></div><div class="world-map"><img class="map-base" src="/assets/cafe/场景素材/地图/地图底图.png" alt="世界地图">' +
                s.branches
                    .map((b) => {
                        const unlocked = s.unlockedBranches.includes(b.id),
                            affordable = s.coins >= b.unlockPrice;
                        return (
                            '<button class="branch-node ' +
                            (!unlocked && !affordable ? "locked" : "") +
                            " " +
                            (!unlocked && affordable ? "available" : "") +
                            '" style="left:' +
                            b.mapX * 100 +
                            "%;top:" +
                            b.mapY * 100 +
                            '%" data-branch="' +
                            b.id +
                            '" aria-label="' +
                            b.displayName +
                            '"><img class="building" src="' +
                            b.image +
                            '" alt=""><span>' +
                            b.displayName +
                            "</span>" +
                            (!unlocked
                                ? '<img class="branch-status" src="/assets/cafe/场景素材/图标/' +
                                  (affordable ? "可解锁徽章" : "未解锁锁头") +
                                  '.png" alt="' +
                                  (affordable ? "可解锁" : "未解锁") +
                                  '">'
                                : "") +
                            (b.id === s.currentBranchId
                                ? '<img class="current-marker" src="/assets/cafe/场景素材/图标/当前位置标记.png" alt="当前位置">'
                                : "") +
                            (b.id === "OLD_STREET" && !s.introStoryPlayed
                                ? '<small class="start-here">从这里开始</small>'
                                : "") +
                            "</button>"
                        );
                    })
                    .join("") +
                '</div><p class="map-help">选择分店，查看详情</p>',
            { wide: true },
        );
        a.root.classList.add("world-map-screen");
        a.root
            .querySelectorAll("[data-branch]")
            .forEach((el) => (el.onclick = () => this.card(el.dataset.branch)));
    }
    card(id) {
        const a = this.app,
            s = this.state,
            b = s.branches.find((b) => b.id === id),
            owned = s.unlockedBranches.includes(id),
            enough = s.coins >= b.unlockPrice;
        a.view.modal(
            '<div class="branch-card"><img src="' +
                b.image +
                '" alt=""><h2>' +
                b.displayName +
                "</h2><p>" +
                b.description +
                "</p><p>" +
                (owned ? "已解锁" : "未解锁") +
                "</p><dl>" +
                [
                    ["咖啡机", b.coffeeMachineCapacity],
                    ["奶泡机", b.milkMachineCapacity],
                    ["特殊设备", b.specialMachineCapacity],
                    ["员工槽位", b.aiEmployeeCapacity],
                ]
                    .map(([n, v]) => "<div><dt>" + n + "</dt><dd>× " + v + "</dd></div>")
                    .join("") +
                "</dl>" +
                (!owned
                    ? "<p><span>解锁价格</span>：" + b.unlockPrice + " <span>金币</span></p>"
                    : "") +
                (b.sceneId === "DEVELOPMENT_CAFE"
                    ? '<p class="muted">开发阶段：暂用现有咖啡店场景，容量已独立配置。</p>'
                    : "") +
                '<form><p class="form-error"></p><button class="primary-button" type="submit" ' +
                (!owned && !enough ? "disabled" : "") +
                ">" +
                (owned ? "进入分店" : enough ? "解锁分店" : "金币不足") +
                '</button><button type="button" class="secondary-button" data-cancel>返回</button></form>' +
                (id === "OLD_STREET"
                    ? '<button type="button" class="text-button" id="replay-story">重温故事</button>'
                    : "") +
                "</div>",
            async () => {
                if (owned) {
                    document.querySelector("dialog[open]").close();
                    await a.enterBranch(id);
                } else {
                    this.confirmUnlock(b);
                }
            },
        );
        const replay = document.getElementById("replay-story");
        if (replay)
            replay.onclick = () => {
                document.querySelector("dialog[open]").close();
                void a.replayStory();
            };
    }
    confirmUnlock(b) {
        queueMicrotask(() =>
            this.app.view.modal(
                "<h2>确认解锁分店</h2><p>" +
                    t(b.displayName) +
                    " · " +
                    b.unlockPrice +
                    " " +
                    t("金币") +
                    '</p><form><p class="form-error"></p><button type="submit" class="primary-button">确认解锁</button><button type="button" data-cancel class="secondary-button">取消</button></form>',
                async () => {
                    this.state = await this.app.api.post("/api/branches/unlock", {
                        branchId: b.id,
                    });
                    this.app.wallet.coins = this.state.coins;
                    this.render();
                },
            ),
        );
    }
}
