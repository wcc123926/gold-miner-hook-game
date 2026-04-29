export enum MineralType {
  GOLD = 'gold',
  STONE = 'stone',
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
  description: string;
}

export interface Mineral {
  id: string;
  type: MineralType;
  x: number;
  y: number;
  size: number;
  value: number;
  weight: number;
  sprite?: Phaser.GameObjects.Arc;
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
  [MineralType.GOLD]: {
    type: MineralType.GOLD,
    name: '金块',
    baseValue: 100,
    baseWeight: 2,
    size: { min: 20, max: 50 },
    color: 0xFFD700,
    description: '闪闪发光的金块'
  },
  [MineralType.STONE]: {
    type: MineralType.STONE,
    name: '石头',
    baseValue: 10,
    baseWeight: 5,
    size: { min: 25, max: 45 },
    color: 0x808080,
    description: '普通的石头'
  },
  [MineralType.DIAMOND]: {
    type: MineralType.DIAMOND,
    name: '钻石',
    baseValue: 500,
    baseWeight: 1,
    size: { min: 15, max: 25 },
    color: 0x00FFFF,
    description: '稀有的钻石'
  },
  [MineralType.DYNAMITE]: {
    type: MineralType.DYNAMITE,
    name: '炸药桶',
    baseValue: -200,
    baseWeight: 3,
    size: { min: 20, max: 30 },
    color: 0xFF0000,
    description: '危险的炸药桶'
  }
};

export const LEVEL_CONFIGS: LevelConfig[] = [
  {
    level: 1,
    name: '新手矿洞',
    targetScore: 500,
    timeLimit: 60,
    minerals: [
      { type: MineralType.GOLD, count: { min: 5, max: 8 } },
      { type: MineralType.STONE, count: { min: 3, max: 5 } },
      { type: MineralType.DIAMOND, count: { min: 1, max: 2 } }
    ],
    hookSpeed: 5,
    hookReturnSpeed: 6
  },
  {
    level: 2,
    name: '初级矿洞',
    targetScore: 1000,
    timeLimit: 60,
    minerals: [
      { type: MineralType.GOLD, count: { min: 6, max: 10 } },
      { type: MineralType.STONE, count: { min: 4, max: 7 } },
      { type: MineralType.DIAMOND, count: { min: 2, max: 4 } },
      { type: MineralType.DYNAMITE, count: { min: 2, max: 4 } }
    ],
    hookSpeed: 6,
    hookReturnSpeed: 7
  },
  {
    level: 3,
    name: '中级矿洞',
    targetScore: 2000,
    timeLimit: 55,
    minerals: [
      { type: MineralType.GOLD, count: { min: 8, max: 12 } },
      { type: MineralType.STONE, count: { min: 5, max: 9 } },
      { type: MineralType.DIAMOND, count: { min: 3, max: 5 } },
      { type: MineralType.DYNAMITE, count: { min: 3, max: 5 } }
    ],
    hookSpeed: 7,
    hookReturnSpeed: 8
  }
];
