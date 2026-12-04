import { ASSETS } from "./AssetConfig.js";
import { createPlatforms } from "./World.js";
import { createMap } from "./Machine.js";
import { valleyPlatforms, valleyEquipment } from "./ValleyScene.js";
// Shared development scene, not six copies. Branch capacities come from the server.
const cafe = {
    background: ASSETS.background,
    platforms: createPlatforms,
    equipment: createMap,
    customerPool: Object.keys(ASSETS.customers),
    orderWeights: null,
};
export const BranchSceneConfig = {
    CAFE: { ...cafe, development: false },
    DEVELOPMENT_CAFE: { ...cafe, development: true },
    VALLEY: {
        ...cafe,
        valley: true,
        development: false,
        platforms: valleyPlatforms,
        equipment: valleyEquipment,
    },
};
