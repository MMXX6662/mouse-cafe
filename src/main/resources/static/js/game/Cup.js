export class Cup {
    constructor() {
        this.espressoShots = 0;
        this.hotWater = false;
        this.milk = false;
        this.syrup = "NONE";
        this.ice = false;
    }
    composition() {
        return {
            espressoShots: this.espressoShots,
            hotWater: this.hotWater,
            milk: this.milk,
            syrup: this.syrup,
            ice: this.ice,
            cupId: this.cupId,
        };
    }
    get name() {
        if (this.hotWater && this.milk) return "混合饮品（配方错误）";
        if (this.espressoShots === 1 && this.hotWater)
            return (this.ice ? "冰" : "") + "美式" + (this.syrup !== "NONE" ? "（多余糖浆）" : "");
        if (this.espressoShots === 1 && this.milk)
            return (
                (this.ice ? "冰" : "") +
                ({ CARAMEL: "焦糖", VANILLA: "香草" }[this.syrup] || "") +
                "拿铁"
            );
        if (this.espressoShots === 1) return "浓缩咖啡";
        if (this.hotWater) return "热水杯";
        if (this.milk) return "牛奶杯";
        return "空杯";
    }
}
