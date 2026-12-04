// Original Chinese filenames; source crop and per-frame foot anchors never change physics.
export const ASSETS = {
    background: {
        path: "/assets/cafe/场景素材/大背景.png",
        source: [0, 0, 1672, 941],
    },
    platforms: {
        upper: {
            path: "/assets/cafe/场景素材/上层长平台.png",
            source: [48, 265, 1957, 193],
        },
        lower: {
            path: "/assets/cafe/场景素材/下层长平台.png",
            source: [36, 259, 1977, 220],
        },
        crate: {
            path: "/assets/cafe/场景素材/木箱.png",
            source: [291, 270, 959, 505],
        },
        stairs: {
            path: "/assets/cafe/场景素材/楼梯.png",
            source: [37, 126, 1474, 811],
        },
    },
    machines: {
        coffee: {
            path: "/assets/cafe/交互素材/咖啡机.png",
            source: [193, 43, 1182, 922],
        },
        cups: {
            path: "/assets/cafe/交互素材/杯架.png",
            source: [26, 348, 1202, 568],
        },
        water: {
            path: "/assets/cafe/交互素材/热水机.png",
            source: [228, 70, 891, 1118],
        },
        milk: {
            path: "/assets/cafe/交互素材/牛奶机.png",
            source: [98, 98, 1087, 1060],
        },
        trash: {
            path: "/assets/cafe/交互素材/垃圾桶.png",
            source: [333, 137, 789, 910],
        },
    },
    customers: {
        BEAR: {
            customerDisplayWidth: 166,
            customerDisplayHeight: 194,
            customerAnchorX: 0.5,
            customerAnchorY: 0,
            states: {
                WAIT: {
                    path: "/assets/cafe/鼠鼠人物照片/顾客熊/熊等待.png",
                    source: [18, 195, 1091, 1126],
                },
                IMPATIENT: {
                    path: "/assets/cafe/鼠鼠人物照片/顾客熊/熊轻微不耐烦.png",
                    source: [10, 151, 1068, 1228],
                },
                UNHAPPY: {
                    path: "/assets/cafe/鼠鼠人物照片/顾客熊/等急了耐烦.png",
                    source: [31, 153, 1077, 1161],
                },
                RECEIVE: {
                    path: "/assets/cafe/鼠鼠人物照片/顾客熊/熊拿到咖啡.png",
                    source: [31, 101, 1073, 1206],
                },
                HAPPY: {
                    path: "/assets/cafe/鼠鼠人物照片/顾客熊/熊满意.png",
                    source: [15, 127, 1071, 1257],
                },
            },
            arrivalDuration: 1.1,
            stopDuration: 0.2,
            arrival: {
                frames: [
                    {
                        path: "/assets/cafe/鼠鼠人物照片/熊入场/熊入场1.png",
                        source: [196, 49, 937, 1159],
                        anchorX: 0.5,
                        anchorY: 1,
                    },
                    {
                        path: "/assets/cafe/鼠鼠人物照片/熊入场/熊入场2.png",
                        source: [225, 50, 826, 1154],
                        anchorX: 0.5,
                        anchorY: 1,
                    },
                ],
                frameDuration: 0.16,
                loop: true,
            },
            stop: {
                path: "/assets/cafe/鼠鼠人物照片/熊入场/熊到位停下.png",
                source: [248, 56, 834, 1145],
                anchorX: 0.5,
                anchorY: 1,
            },
        },
        FOX: {
            customerDisplayWidth: 166,
            customerDisplayHeight: 194,
            customerAnchorX: 0.5,
            customerAnchorY: 0,
            states: {
                WAIT: {
                    path: "/assets/cafe/鼠鼠人物照片/狐狸人物照片/狐狸等待.png",
                    source: [41, 60, 1019, 1340],
                },
                IMPATIENT: {
                    path: "/assets/cafe/鼠鼠人物照片/狐狸人物照片/狐狸轻微不耐烦.png",
                    source: [43, 86, 1024, 1299],
                },
                UNHAPPY: {
                    path: "/assets/cafe/鼠鼠人物照片/狐狸人物照片/狐狸不耐烦.png",
                    source: [37, 64, 1033, 1349],
                },
                RECEIVE: {
                    path: "/assets/cafe/鼠鼠人物照片/狐狸人物照片/狐狸拿到咖啡.png",
                    source: [29, 66, 1021, 1324],
                },
                HAPPY: {
                    path: "/assets/cafe/鼠鼠人物照片/狐狸人物照片/狐狸满意.png",
                    source: [43, 73, 1019, 1325],
                },
            },
            arrivalDuration: 0.9,
            stopDuration: 0.2,
            arrival: {
                frames: [
                    {
                        path: "/assets/cafe/鼠鼠人物照片/狐狸入场/狐狸入场1.png",
                        source: [105, 28, 938, 1204],
                        anchorX: 0.5,
                        anchorY: 1,
                    },
                    {
                        path: "/assets/cafe/鼠鼠人物照片/狐狸入场/狐狸入场2.png",
                        source: [111, 36, 951, 1181],
                        anchorX: 0.5,
                        anchorY: 1,
                    },
                ],
                frameDuration: 0.16,
                loop: true,
            },
            stop: {
                path: "/assets/cafe/鼠鼠人物照片/狐狸入场/狐狸到位停下.png",
                source: [190, 48, 901, 1159],
                anchorX: 0.5,
                anchorY: 1,
            },
        },
        CAT: {
            customerDisplayWidth: 166,
            customerDisplayHeight: 194,
            customerAnchorX: 0.5,
            customerAnchorY: 0,
            states: {
                WAIT: {
                    path: "/assets/cafe/鼠鼠人物照片/猫人物照片/猫等待.png",
                    source: [12, 99, 1098, 1217],
                },
                IMPATIENT: {
                    path: "/assets/cafe/鼠鼠人物照片/猫人物照片/猫轻微不耐烦.png",
                    source: [0, 202, 1082, 1086],
                },
                UNHAPPY: {
                    path: "/assets/cafe/鼠鼠人物照片/猫人物照片/猫不耐烦.png",
                    source: [12, 33, 1210, 1216],
                },
                RECEIVE: {
                    path: "/assets/cafe/鼠鼠人物照片/猫人物照片/猫拿到咖啡.png",
                    source: [11, 235, 1055, 1075],
                },
                HAPPY: {
                    path: "/assets/cafe/鼠鼠人物照片/猫人物照片/猫满意.png",
                    source: [19, 170, 1056, 1165],
                },
            },
            arrivalDuration: 0.95,
            stopDuration: 0.2,
            arrival: {
                frames: [
                    {
                        path: "/assets/cafe/鼠鼠人物照片/猫入场/猫入场1.png",
                        source: [189, 58, 906, 1159],
                        anchorX: 0.5,
                        anchorY: 1,
                    },
                    {
                        path: "/assets/cafe/鼠鼠人物照片/猫入场/猫入场2.png",
                        source: [204, 61, 883, 1141],
                        anchorX: 0.5,
                        anchorY: 1,
                    },
                ],
                frameDuration: 0.16,
                loop: true,
            },
            stop: {
                path: "/assets/cafe/鼠鼠人物照片/猫入场/猫到位等待.png",
                source: [200, 49, 897, 1167],
                anchorX: 0.5,
                anchorY: 1,
            },
        },
    },
    cups: {
        EMPTY: {
            path: "/assets/cafe/杯子/空杯.png",
            source: [308, 248, 1005, 596],
        },
        ESPRESSO: {
            path: "/assets/cafe/杯子/Espresso.png",
            source: [274, 249, 1101, 644],
        },
        AMERICANO: {
            path: "/assets/cafe/杯子/美式.png",
            source: [268, 58, 1108, 853],
        },
        LATTE: {
            path: "/assets/cafe/杯子/拿铁.png",
            source: [57, 312, 1183, 721],
        },
        windowSill: {
            path: "/assets/cafe/杯子/前景遮挡条.png",
            source: [6, 404, 2037, 88],
        },
    },
    comics: [
        {
            path: "/assets/cafe/背景故事漫画/分镜1.png",
            source: [0, 0, 1536, 1024],
        },
        {
            path: "/assets/cafe/背景故事漫画/分镜2.png",
            source: [0, 0, 1448, 1086],
        },
        {
            path: "/assets/cafe/背景故事漫画/分镜3.png",
            source: [0, 0, 1536, 1024],
        },
        {
            path: "/assets/cafe/背景故事漫画/分镜4.png",
            source: [0, 0, 1536, 1024],
        },
        {
            path: "/assets/cafe/背景故事漫画/分镜5.png",
            source: [0, 0, 1536, 1024],
        },
        {
            path: "/assets/cafe/背景故事漫画/分镜6.png",
            source: [0, 0, 1448, 1086],
        },
    ],
    playerAnimations: {
        IDLE: {
            frames: [
                {
                    path: "/assets/cafe/鼠鼠人物照片/待机鼠鼠/待机1.png",
                    source: [202, 90, 787, 1072],
                    anchorX: 0.6772554002541296,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/待机鼠鼠/待机2.png",
                    source: [192, 88, 798, 1073],
                    anchorX: 0.6842105263157895,
                    anchorY: 1,
                },
            ],
            frameDuration: 0.4,
            loop: true,
        },
        RUN: {
            frames: [
                {
                    path: "/assets/cafe/鼠鼠人物照片/跑步鼠鼠/跑步1.png",
                    source: [100, 119, 1013, 1050],
                    anchorX: 0.6614017769002961,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/跑步鼠鼠/跑步2.png",
                    source: [129, 151, 999, 1003],
                    anchorX: 0.6116116116116116,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/跑步鼠鼠/跑步3.png",
                    source: [96, 113, 1017, 1060],
                    anchorX: 0.672566371681416,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/跑步鼠鼠/跑步4.png",
                    source: [110, 86, 1000, 1086],
                    anchorX: 0.63,
                    anchorY: 1,
                },
            ],
            frameDuration: 0.1,
            loop: true,
        },
        HOLD_IDLE: {
            frames: [
                {
                    path: "/assets/cafe/鼠鼠人物照片/持杯待机鼠鼠/持杯待机1.png",
                    source: [190, 53, 801, 1144],
                    anchorX: 0.7016229712858927,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/持杯待机鼠鼠/持杯待机2.png",
                    source: [195, 53, 801, 1145],
                    anchorX: 0.6991260923845194,
                    anchorY: 1,
                },
            ],
            frameDuration: 0.5,
            loop: true,
        },
        HOLD_RUN: {
            frames: [
                {
                    path: "/assets/cafe/鼠鼠人物照片/跑步持杯鼠鼠/跑步持杯1.png",
                    source: [102, 112, 1014, 1071],
                    anchorX: 0.6785009861932939,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/跑步持杯鼠鼠/跑步持杯2.png",
                    source: [87, 79, 1071, 1115],
                    anchorX: 0.6657329598506069,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/跑步持杯鼠鼠/跑步持杯3.png",
                    source: [46, 58, 1063, 1135],
                    anchorX: 0.6773283160865475,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/跑步持杯鼠鼠/跑步持杯4.png",
                    source: [94, 113, 1037, 1057],
                    anchorX: 0.6682738669238187,
                    anchorY: 1,
                },
            ],
            frameDuration: 0.11764705882352941,
            loop: true,
        },
        INTERACT: {
            frames: [
                {
                    path: "/assets/cafe/鼠鼠人物照片/交互鼠鼠/交互1.png",
                    source: [150, 99, 956, 1076],
                    anchorX: 0.5690376569037657,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/交互鼠鼠/交互2.png",
                    source: [126, 113, 1054, 1061],
                    anchorX: 0.538899430740038,
                    anchorY: 1,
                },
                {
                    path: "/assets/cafe/鼠鼠人物照片/交互鼠鼠/交互1.png",
                    source: [150, 99, 956, 1076],
                    anchorX: 0.5690376569037657,
                    anchorY: 1,
                },
            ],
            frameDuration: 0.1,
            loop: false,
        },
        JUMP_START: {
            frames: [
                {
                    path: "/assets/cafe/鼠鼠人物照片/跳跃鼠鼠/跳跃1.png",
                    source: [165, 113, 928, 1055],
                    anchorX: 0.6411637931034483,
                    anchorY: 1,
                },
            ],
            frameDuration: 1,
            loop: false,
        },
        JUMP_APEX: {
            frames: [
                {
                    path: "/assets/cafe/鼠鼠人物照片/跳跃鼠鼠/跳跃2.png",
                    source: [190, 84, 864, 1044],
                    anchorX: 0.6365740740740741,
                    anchorY: 1,
                },
            ],
            frameDuration: 1,
            loop: false,
        },
        FALL: {
            frames: [
                {
                    path: "/assets/cafe/鼠鼠人物照片/跳跃鼠鼠/跳跃3.png",
                    source: [188, 87, 864, 1095],
                    anchorX: 0.6388888888888888,
                    anchorY: 1,
                },
            ],
            frameDuration: 1,
            loop: false,
        },
    },
};
export const PLAYER_ANIMATIONS = ASSETS.playerAnimations;
export const CUP_RENDER_WIDTH = 28,
    CUP_RENDER_HEIGHT = 19,
    cupAnchorX = 0.5,
    cupAnchorY = 1;
export const WINDOW = {
    x: 480,
    y: 0,
    width: 444,
    height: 134,
    sillY: 134,
    sillHeight: 9,
};
export const DEBUG = false;
