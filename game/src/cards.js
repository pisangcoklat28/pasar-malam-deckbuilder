// PASAR MALAM data tables. Card effects are plain data rows; the world
// resolver reads the numbers, and card text is regenerated from them so
// upgrades never drift from what a card actually does.
//
// Effect fields: dmg (per hit), hits, all (every enemy), block, heal,
// draw, pedas (burn stacks), weak (turns), bumbu (strength), drawPower
// (extra cards each turn), exhaust, unplayable.

export const CARDS = {
  kopi:      { name: 'Kopi Tubruk',        icon: '☕', cost: 1, type: 'attack', rarity: 'starter',  dmg: 6 },
  gorengan:  { name: 'Gorengan Hangat',    icon: '🍢', cost: 1, type: 'attack', rarity: 'starter',  dmg: 4, block: 3 },
  senyum:    { name: 'Senyum Manis',       icon: '😊', cost: 1, type: 'skill',  rarity: 'starter',  block: 7 },
  sambal:    { name: 'Sambal Extra',       icon: '🌶', cost: 0, type: 'attack', rarity: 'common',   dmg: 3, pedas: 2 },
  esteh:     { name: 'Es Teh Manis',       icon: '🧋', cost: 1, type: 'skill',  rarity: 'common',   heal: 4, exhaust: true },
  nasikucing:{ name: 'Nasi Kucing',        icon: '🍙', cost: 1, type: 'attack', rarity: 'common',   dmg: 9 },
  kerupuk:   { name: 'Kerupuk Rame',       icon: '🍘', cost: 1, type: 'attack', rarity: 'common',   dmg: 3, hits: 2 },
  wedang:    { name: 'Wedang Jahe',        icon: '🫚', cost: 1, type: 'skill',  rarity: 'common',   block: 5, draw: 1 },
  pantun:    { name: 'Pantun Jualan',      icon: '🎤', cost: 0, type: 'skill',  rarity: 'common',   draw: 2, exhaust: true },
  hargapas:  { name: 'Harga Pas!',         icon: '🏷', cost: 1, type: 'skill',  rarity: 'common',   weak: 2 },
  pisang:    { name: 'Pisang Goreng',      icon: '🍌', cost: 1, type: 'attack', rarity: 'common',   dmg: 5, heal: 2 },
  sate:      { name: 'Sate Usus Bakar',    icon: '🍖', cost: 2, type: 'attack', rarity: 'uncommon', dmg: 15 },
  traktir:   { name: 'Traktir Tetangga',   icon: '🎉', cost: 1, type: 'attack', rarity: 'uncommon', dmg: 7, all: true },
  kinclong:  { name: 'Gerobak Kinclong',   icon: '✨', cost: 2, type: 'skill',  rarity: 'uncommon', block: 12, draw: 1 },
  cabai:     { name: 'Cabai Rawit',        icon: '🔥', cost: 1, type: 'skill',  rarity: 'uncommon', pedas: 5 },
  petromak:  { name: 'Lampu Petromak',     icon: '🏮', cost: 1, type: 'power',  rarity: 'uncommon', bumbu: 1 },
  resep:     { name: 'Resep Rahasia',      icon: '📜', cost: 1, type: 'power',  rarity: 'rare',     drawPower: 1 },
  dangdut:   { name: 'Dangdut Koplo',      icon: '🪩', cost: 2, type: 'attack', rarity: 'rare',     dmg: 10, all: true, weak: 1 },
  ronde:     { name: 'Ronde Jahe Spesial', icon: '🍡', cost: 2, type: 'attack', rarity: 'rare',     dmg: 12, heal: 5 },
  bon:       { name: 'Bon Kosong',         icon: '🧾', cost: 9, type: 'skill',  rarity: 'curse',    unplayable: true },
};

export const STARTER_DECK = [
  'kopi', 'kopi', 'kopi', 'kopi',
  'gorengan', 'gorengan', 'gorengan',
  'senyum', 'senyum', 'senyum',
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) =>
  ['common', 'uncommon', 'rare'].includes(CARDS[id].rarity));

// Intent rows: { kind: 'atk'|'multi'|'block'|'buff'|'steal'|'weak', v }
export const ENEMIES = {
  galau:        { name: 'Pembeli Galau',    hp: 24, color: '#4a7fd4', hat: 'cap',
    intents: [{ kind: 'atk', v: 6 }, { kind: 'block', v: 6 }, { kind: 'atk', v: 7 }] },
  nawar:        { name: 'Ibu Nawar',        hp: 30, color: '#ef6aa5', hat: 'bun',
    intents: [{ kind: 'atk', v: 7 }, { kind: 'steal', v: 6 }, { kind: 'atk', v: 8 }, { kind: 'block', v: 8 }] },
  tongkrongan:  { name: 'Anak Tongkrongan', hp: 20, color: '#58b368', hat: 'hood',
    intents: [{ kind: 'atk', v: 5 }, { kind: 'atk', v: 6 }, { kind: 'buff', v: 1 }] },
  preman:       { name: 'Preman Parkir',    hp: 38, color: '#3a3f4a', hat: 'shades',
    intents: [{ kind: 'atk', v: 9 }, { kind: 'buff', v: 2 }, { kind: 'atk', v: 10 }, { kind: 'block', v: 8 }] },
  hujan:        { name: 'Hujan Deras',      hp: 28, color: '#5b7fa6', hat: 'cloud',
    intents: [{ kind: 'atk', v: 8 }, { kind: 'weak', v: 1 }, { kind: 'atk', v: 9 }] },
  influencer:   { name: 'Influencer Live',  hp: 32, color: '#8b5cc7', hat: 'phone',
    intents: [{ kind: 'buff', v: 2 }, { kind: 'atk', v: 7 }, { kind: 'atk', v: 7 }, { kind: 'block', v: 10 }] },
  juragan:      { name: 'Juragan Kontrakan', hp: 60, color: '#8a5a2b', hat: 'peci', elite: true,
    intents: [{ kind: 'atk', v: 11 }, { kind: 'block', v: 12 }, { kind: 'buff', v: 2 }, { kind: 'atk', v: 13 }] },
  lurah:        { name: 'LURAH PASAR',      hp: 98, color: '#b83a2e', hat: 'crown', boss: true,
    intents: [{ kind: 'atk', v: 12 }, { kind: 'block', v: 14 }, { kind: 'multi', v: 7 },
              { kind: 'buff', v: 2 }, { kind: 'atk', v: 15 }, { kind: 'weak', v: 1 }] },
};

export const RELICS = {
  sendok:   { name: 'Sendok Emas',  icon: '🥄', text: 'Semua sajian +1 Rasa.' },
  payung:   { name: 'Payung Warna', icon: '☂️', text: 'Awal gelut +8 Sabar.' },
  termos:   { name: 'Termos Ajaib', icon: '🫖', text: 'Giliran pertama +1 Tenaga.' },
  celengan: { name: 'Celengan Ayam', icon: '🐔', text: 'Menang gelut +6 koin.' },
};

export const EVENTS = [
  {
    id: 'gerimis', title: 'Gerimis Datang', icon: '🌦',
    story: 'Langit menetes. Pelanggan berlarian cari atap, tapi yang bertahan pasti lapar berat.',
    choices: [
      { label: 'Berteduh sebentar', sub: '+9 Semangat', fx: { heal: 9 } },
      { label: 'Tetap jualan!', sub: '+32 koin, −6 Semangat', fx: { coins: 32, hurt: 6 } },
    ],
  },
  {
    id: 'pengamen', title: 'Pengamen Lewat', icon: '🎸',
    story: 'Pengamen dangdut berhenti di gerobakmu. Lagunya enak, dompetnya tipis.',
    choices: [
      { label: 'Traktir dia makan', sub: 'Buang 1 kartu dari menu', fx: { remove: true } },
      { label: 'Sawer 15 koin', sub: 'Dapat kartu acak', fx: { pay: 15, card: true } },
    ],
  },
  {
    id: 'lomba', title: 'Lomba Makan Kerupuk', icon: '🏆',
    story: 'Panitia pasar butuh sponsor kerupuk. Hadiahnya lumayan, gigimu yang jadi taruhan.',
    choices: [
      { label: 'Jadi sponsor', sub: '−5 Semangat, +45 koin', fx: { hurt: 5, coins: 45 } },
      { label: 'Nonton saja', sub: '+6 Semangat', fx: { heal: 6 } },
    ],
  },
];

const TYPE_LABELS = { attack: 'SAJIAN', skill: 'JURUS', power: 'DAYA' };
export const RARITY_COLORS = {
  starter: '#9a9a9a', common: '#3fae5a', uncommon: '#3a7bd5', rare: '#f2b234', curse: '#555560',
};

// Resolve a deck instance { id, up } into display + effect numbers.
// Upgrade: dmg +3, block +3, heal +2, pedas +2, name gains a +.
export function cardDef(inst) {
  const base = CARDS[inst.id];
  const d = { ...base, id: inst.id, up: !!inst.up };
  if (d.up) {
    if (d.dmg) d.dmg += 3;
    if (d.block) d.block += 3;
    if (d.heal) d.heal += 2;
    if (d.pedas) d.pedas += 2;
    d.name = base.name + '+';
  }
  d.typeLabel = TYPE_LABELS[d.type];
  d.text = cardText(d);
  return d;
}

export function cardText(d) {
  if (d.unplayable) return 'Tidak bisa dimainkan. Buang dari menu!';
  const parts = [];
  if (d.dmg) {
    let s = `Sajikan ${d.dmg} Rasa`;
    if (d.hits > 1) s += ` ×${d.hits}`;
    if (d.all) s += ' ke semua pelanggan';
    parts.push(s + '.');
  }
  if (d.pedas) parts.push(`Kepedasan ${d.pedas}.`);
  if (d.weak) parts.push(d.all ? `Semua Lelah ${d.weak}.` : `Lelah ${d.weak}.`);
  if (d.block) parts.push(`+${d.block} Sabar.`);
  if (d.heal) parts.push(`+${d.heal} Semangat.`);
  if (d.bumbu) parts.push(`+${d.bumbu} Bumbu.`);
  if (d.drawPower) parts.push(`Ambil +${d.drawPower} kartu tiap giliran.`);
  if (d.draw) parts.push(`Ambil ${d.draw} kartu.`);
  if (d.exhaust || d.type === 'power') parts.push('Habis.');
  return parts.join(' ');
}

export function priceOf(id) {
  const r = CARDS[id].rarity;
  if (r === 'rare') return 75;
  if (r === 'uncommon') return 50;
  return 35;
}
