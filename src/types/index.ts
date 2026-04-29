export enum MineralType {
  GOLD_SMALL = 'gold_small',
  GOLD_MEDIUM = 'gold_medium',
  GOLD_LARGE = 'gold_large',
  STONE_SMALL = 'stone_small',
  STONE_MEDIUM = 'stone_medium',
  STONE_LARGE = 'stone_large',
  DIAMOND = 'diamond',
  DYNAMITE = 'dynamite'
}

export interface MineralConfig {
  type: MineralType;
  name: string;
  baseValue: number;
  baseWeight: number;
  size: { min: number; max: number };
  color: number;
  highlightColor: number;
  description: string;
  shapeVariants: number;
}

export interface Mineral {
  id: string;
  type: MineralType;
  x: number;
  y: number;
  size: number;
  value: number;
  weight: number;
  shapeVariant: number;
  rotation: number;
  sprite?: Phaser.GameObjects.GameObject;
}

export interface LevelConfig {
  level: number;
  name: string;
  targetScore: number;
  timeLimit: number;
  minerals: {
    type: MineralType;
    count: { min: number; max: number };
  }[];
  hookSpeed: number;
  hookReturnSpeed: number;
}

export interface GameState {
  currentLevel: number;
  score: number;
  timeLeft: number;
  isPlaying: boolean;
  isGameOver: boolean;
  isLevelComplete: boolean;
}

export const MINERAL_CONFIGS: Record<MineralType, MineralConfig> = {
  [MineralType.GOLD_SMALL]: {
    type: MineralType.GOLD_SMALL,
    name: '小金块',
    baseValue: 50,
    baseWeight: 1,
    size: { min: 15, max: 25 },
    color: 0xDAA520,
    highlightColor: 0xFFD700,
    description: '小颗粒金块',
    shapeVariants: 3
  },
  [MineralType.GOLD_MEDIUM]: {
    type: MineralType.GOLD_MEDIUM,
    name: '中金块',
    baseValue: 150,
    baseWeight: 3,
    size: { min: 30, max: 45 },
    color: 0xDAA520,
    highlightColor: 0xFFD700,
    description: '中等大小金块',
    shapeVariants: 4
  },
  [MineralType.GOLD_LARGE]: {
    type: MineralType.GOLD_LARGE,
    name: '大金块',
    baseValue: 300,
    baseWeight: 6,
    size: { min: 50, max: 70 },
    color: 0xDAA520,
    highlightColor: 0xFFD700,
    description: '大型金块，价值高但较重',
    shapeVariants: 4
  },
  [MineralType.STONE_SMALL]: {
    type: MineralType.STONE_SMALL,
    name: '小石头',
    baseValue: 5,
    baseWeight: 3,
    size: { min: 18, max: 28 },
    color: 0x696969,
    highlightColor: 0xA9A9A9,
    description: '小石块，轻但分值低',
    shapeVariants: 3
  },
  [MineralType.STONE_MEDIUM]: {
    type: MineralType.STONE_MEDIUM,
    name: '中石头',
    baseValue: 10,
    baseWeight: 6,
    size: { min: 35, max: 50 },
    color: 0x5A5A5A,
    highlightColor: 0x808080,
    description: '中等石块，重且分值低',
    shapeVariants: 4
  },
  [MineralType.STONE_LARGE]: {
    type: MineralType.STONE_LARGE,
    name: '大石头',
    baseValue: 20,
    baseWeight: 12,
    size: { min: 55, max: 75 },
    color: 0x4A4A4A,
    highlightColor: 0x707070,
    description: '巨型石块，非常重，尽量避开',
    shapeVariants: 4
  },
  [MineralType.DIAMOND]: {
    type: MineralType.DIAMOND,
    name: '钻石',
    baseValue: 600,
    baseWeight: 0.5,
    size: { min: 18, max: 30 },
    color: 0x00CED1,
    highlightColor: 0x00FFFF,
    description: '稀有的钻石，分值极高且很轻',
    shapeVariants: 3
  },
  [MineralType.DYNAMITE]: {
    type: MineralType.DYNAMITE,
    name: '炸药桶',
    baseValue: -300,
    baseWeight: 2,
    size: { min: 22, max: 32 },
    color: 0x8B0000,
    highlightColor: 0xFF4500,
    description: '危险的炸药桶，碰到会扣分',
    shapeVariants: 1
  }
};

export const LEVEL_CONFIGS: LevelConfig[] = [
  {
    level: 1,
    name: '新手矿洞',
    targetScore: 800,
    timeLimit: 60,
    minerals: [
      { type: MineralType.GOLD_SMALL, count: { min: 4, max: 6 } },
      { type: MineralType.GOLD_MEDIUM, count: { min: 2, max: 4 } },
      { type: MineralType.GOLD_LARGE, count: { min: 1, max: 2 } },
      { type: MineralType.STONE_SMALL, count: { min: 2, max: 4 } },
      { type: MineralType.STONE_MEDIUM, count: { min: 1, max: 3 } },
      { type: MineralType.DIAMOND, count: { min: 1, max: 2 } }
    ],
    hookSpeed: 6,
    hookReturnSpeed: 7
  },
  {
    level: 2,
    name: '初级矿洞',
    targetScore: 1500,
    timeLimit: 60,
    minerals: [
      { type: MineralType.GOLD_SMALL, count: { min: 4, max: 7 } },
      { type: MineralType.GOLD_MEDIUM, count: { min: 3, max: 5 } },
      { type: MineralType.GOLD_LARGE, count: { min: 1, max: 3 } },
      { type: MineralType.STONE_SMALL, count: { min: 3, max: 5 } },
      { type: MineralType.STONE_MEDIUM, count: { min: 2, max: 4 } },
      { type: MineralType.STONE_LARGE, count: { min: 1, max: 2 } },
      { type: MineralType.DIAMOND, count: { min: 2, max: 3 } },
      { type: MineralType.DYNAMITE, count: { min: 2, max: 3 } }
    ],
    hookSpeed: 7,
    hookReturnSpeed: 8
  },
  {
    level: 3,
    name: '中级矿洞',
    targetScore: 2500,
    timeLimit: 55,
    minerals: [
      { type: MineralType.GOLD_SMALL, count: { min: 5, max: 8 } },
      { type: MineralType.GOLD_MEDIUM, count: { min: 4, max: 6 } },
      { type: MineralType.GOLD_LARGE, count: { min: 2, max: 4 } },
      { type: MineralType.STONE_SMALL, count: { min: 4, max: 6 } },
      { type: MineralType.STONE_MEDIUM, count: { min: 3, max: 5 } },
      { type: MineralType.STONE_LARGE, count: { min: 2, max: 3 } },
      { type: MineralType.DIAMOND, count: { min: 3, max: 5 } },
      { type: MineralType.DYNAMITE, count: { min: 3, max: 5 } }
    ],
    hookSpeed: 8,
    hookReturnSpeed: 9
  }
];
