// PASAR MALAM — shared constants: canvas, player, map stages, economy, palette.
export const W = 1280;
export const H = 800;

export const PLAYER = {
  name: 'Mbak Rara',
  maxHp: 44,
  energy: 3,
  handSize: 5,
  handCap: 9,
  startCoins: 35,
};

// Node kinds per stage, before the run RNG shuffles stages 1..6.
export const STAGES = [
  ['battle'],
  ['battle', 'battle', 'event'],
  ['battle', 'shop', 'battle'],
  ['elite', 'battle', 'rest'],
  ['battle', 'event', 'shop'],
  ['rest', 'elite', 'battle'],
  ['battle', 'rest', 'battle'],
  ['boss'],
];

export const ECONOMY = {
  rewardCoinsMin: 12,
  rewardCoinsMax: 20,
  eliteBonus: 18,
  celenganBonus: 6,
  skipCoins: 5,
  restHealShare: 0.32,
  priceCommon: 35,
  priceUncommon: 50,
  priceRare: 75,
  priceRelic: 90,
  jamuHeal: 14,
  jamuPrice: 18,
  removePrice: 25,
};

export const COLORS = {
  skyTop: '#131a3a',
  skyMid: '#2b2350',
  skyLow: '#5a2d4e',
  ground: '#241a2e',
  paper: '#f7e8c9',
  ink: '#33241a',
  red: '#d92626',
  teal: '#1fa8a0',
  gold: '#f2b234',
  pink: '#ef6aa5',
  attack: '#b83a2e',
  skill: '#1f7a72',
  power: '#6d4a9e',
  curse: '#4a4a55',
  panel: 'rgba(24,16,38,0.94)',
  button: '#b83a2e',
  buttonHover: '#e04a3a',
};

export const NODE_LABELS = {
  battle: { icon: '⚔', label: 'Pelanggan' },
  elite: { icon: '★', label: 'Pelanggan VIP' },
  rest: { icon: '☕', label: 'Istirahat' },
  shop: { icon: '🛒', label: 'Toko Kelontong' },
  event: { icon: '?', label: 'Kejadian' },
  boss: { icon: '👑', label: 'LURAH PASAR' },
};
