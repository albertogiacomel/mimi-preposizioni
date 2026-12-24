/**
 * Core engine and rules for Mimi Preposizioni
 * Pure ESM module, strictly typed.
 */

export type PrepositionKey =
  | 'on'
  | 'in'
  | 'under'
  | 'in front of'
  | 'behind'
  | 'next to'
  | 'between';

export interface PrepositionData {
  key: PrepositionKey;
  posClass: string;
  icon: string;
  enWord: string;
  itWord: string;
  enSentence: string;
  itSentence: string;
  enPrompt: string;
  itPrompt: string;
}

export const PREPOSITIONS: Record<PrepositionKey, PrepositionData> = {
  'on': {
    key: 'on',
    posClass: 'pos-on',
    icon: '🔼',
    enWord: 'ON',
    itWord: 'SOPRA',
    enSentence: 'The cat is ON the box!',
    itSentence: 'Il gatto è SOPRA la scatola!',
    enPrompt: 'Put Mimi ON the box!',
    itPrompt: 'Metti Mimi SOPRA la scatola!'
  },
  'in': {
    key: 'in',
    posClass: 'pos-in',
    icon: '📥',
    enWord: 'IN',
    itWord: 'DENTRO',
    enSentence: 'The cat is IN the box!',
    itSentence: 'Il gatto è DENTRO la scatola!',
    enPrompt: 'Put Mimi IN the box!',
    itPrompt: 'Metti Mimi DENTRO la scatola!'
  },
  'under': {
    key: 'under',
    posClass: 'pos-under',
    icon: '🔽',
    enWord: 'UNDER',
    itWord: 'SOTTO',
    enSentence: 'The cat is UNDER the box!',
    itSentence: 'Il gatto è SOTTO la scatola!',
    enPrompt: 'Put Mimi UNDER the box!',
    itPrompt: 'Metti Mimi SOTTO la scatola!'
  },
  'in front of': {
    key: 'in front of',
    posClass: 'pos-in-front-of',
    icon: '👀',
    enWord: 'IN FRONT OF',
    itWord: 'DAVANTI A',
    enSentence: 'The cat is IN FRONT OF the box!',
    itSentence: 'Il gatto è DAVANTI alla scatola!',
    enPrompt: 'Put Mimi IN FRONT OF the box!',
    itPrompt: 'Metti Mimi DAVANTI alla scatola!'
  },
  'behind': {
    key: 'behind',
    posClass: 'pos-behind',
    icon: '🙈',
    enWord: 'BEHIND',
    itWord: 'DIETRO',
    enSentence: 'The cat is BEHIND the box!',
    itSentence: 'Il gatto è DIETRO la scatola!',
    enPrompt: 'Put Mimi BEHIND the box!',
    itPrompt: 'Metti Mimi DIETRO la scatola!'
  },
  'next to': {
    key: 'next to',
    posClass: 'pos-next-to',
    icon: '👉',
    enWord: 'NEXT TO',
    itWord: 'ACCANTO A',
    enSentence: 'The cat is NEXT TO the box!',
    itSentence: 'Il gatto è ACCANTO alla scatola!',
    enPrompt: 'Put Mimi NEXT TO the box!',
    itPrompt: 'Metti Mimi ACCANTO alla scatola!'
  },
  'between': {
    key: 'between',
    posClass: 'pos-between',
    icon: '↔️',
    enWord: 'BETWEEN',
    itWord: 'IN MEZZO A',
    enSentence: 'The cat is BETWEEN the boxes!',
    itSentence: 'Il gatto è IN MEZZO alle scatole!',
    enPrompt: 'Put Mimi BETWEEN the boxes!',
    itPrompt: 'Metti Mimi IN MEZZO alle scatole!'
  }
};

export const PREPOSITION_KEYS: readonly PrepositionKey[] = Object.keys(
  PREPOSITIONS
) as PrepositionKey[];

export type GameMode = 'explore' | 'quiz' | 'place';

export interface GameState {
  mode: GameMode;
  currentPrep: PrepositionKey;
  targetPrep: PrepositionKey | null;
  stars: number;
}

export function createInitialState(): GameState {
  return {
    mode: 'explore',
    currentPrep: 'on',
    targetPrep: null,
    stars: 0
  };
}

function createDefaultRng(): () => number {
  let seed = Date.now() >>> 0;
  try {
    if (typeof window !== 'undefined') {
      const m = /(?:^|[#&])seed=(\d+)/.exec(window.location.hash);
      const q = new URLSearchParams(window.location.search).get('seed');
      const raw = m?.[1] ?? (q && /^\d+$/.test(q) ? q : null);
      if (raw) seed = Number.parseInt(raw, 10) >>> 0;
    }
  } catch {
    // Non-browser environment
  }
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const defaultRng: () => number = createDefaultRng();

export function pickRandomPreposition(
  exclude?: PrepositionKey | null,
  random: () => number = defaultRng
): PrepositionKey {
  const pool = exclude
    ? PREPOSITION_KEYS.filter((k) => k !== exclude)
    : PREPOSITION_KEYS;
  const idx = Math.floor(random() * pool.length);
  return pool[idx] ?? 'on';
}

export function validateAnswer(selected: string, target: PrepositionKey): boolean {
  return selected.trim().toLowerCase() === target.trim().toLowerCase();
}

/**
 * Storage management with version validation and fallback per kit rules.
 */
const STORAGE_KEY = 'mimi_preposizioni_save_v1';

export function loadStars(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    if (typeof data === 'object' && data !== null && typeof data.stars === 'number') {
      return Math.max(0, Math.floor(data.stars));
    }
    return 0;
  } catch {
    return 0;
  }
}

export function saveStars(stars: number): boolean {
  try {
    const payload = JSON.stringify({ version: 1, stars });
    localStorage.setItem(STORAGE_KEY, payload);
    return true;
  } catch {
    return false;
  }
}
