/**
 * Traduz o nome da cor de um filamento ("Azul", "verde claro", "Transparente"...) em uma cor para a amostra do card.
 * O campo é texto livre, então nomes que não reconhecemos recebem uma amostra neutra em vez de uma cor errada.
 */
export interface FilamentColor {
  /** Valor para a propriedade CSS `background`. Vazio quando a cor não foi reconhecida. */
  css: string;
  known: boolean;
}

interface Entry { words: string[]; css: string; /** nomes específicos ("verde água") vencem os genéricos ("verde") */ specific?: boolean }

const CATALOG: Entry[] = [
  { words: ['preto', 'preta', 'black'], css: '#161616' },
  { words: ['branco', 'branca', 'white'], css: '#f5f5f5' },
  { words: ['grafite', 'chumbo'], css: '#4b5563', specific: true },
  { words: ['cinza', 'gray', 'grey'], css: '#9ca3af' },
  { words: ['prata', 'silver'], css: '#c0c0c0' },
  { words: ['marinho'], css: '#1e3a8a', specific: true },
  { words: ['turquesa'], css: '#14b8a6', specific: true },
  { words: ['ciano', 'cyan'], css: '#06b6d4', specific: true },
  { words: ['azul', 'blue'], css: '#2563eb' },
  { words: ['agua'], css: '#5eead4', specific: true }, // verde-água
  { words: ['limao', 'lima', 'lime'], css: '#84cc16', specific: true },
  { words: ['verde', 'green'], css: '#16a34a' },
  { words: ['vermelho', 'vermelha', 'red'], css: '#dc2626' },
  { words: ['laranja', 'orange'], css: '#f97316' },
  { words: ['amarelo', 'amarela', 'yellow'], css: '#facc15' },
  { words: ['dourado', 'dourada', 'ouro', 'gold'], css: '#d4af37' },
  { words: ['magenta'], css: '#d946ef', specific: true },
  { words: ['lilas'], css: '#c084fc', specific: true },
  { words: ['rosa', 'pink'], css: '#ec4899' },
  { words: ['roxo', 'roxa', 'violeta', 'purple'], css: '#7c3aed' },
  { words: ['madeira', 'wood'], css: '#b07d4b', specific: true },
  { words: ['marrom', 'brown'], css: '#7c4a21' },
  { words: ['cobre', 'bronze', 'copper'], css: '#b87333' },
  { words: ['bege', 'natural', 'creme'], css: '#e7d7b8' },
  { words: ['transparente', 'translucido', 'translucida', 'cristal', 'clear'], css: 'repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%) 50% / 8px 8px', specific: true },
  { words: ['multicor', 'multicolor', 'colorido', 'colorida', 'arco', 'rainbow', 'gradiente'], css: 'conic-gradient(#ef4444, #facc15, #22c55e, #3b82f6, #a855f7, #ef4444)', specific: true },
];

const LIGHTER = new Set(['claro', 'clara', 'light', 'pastel']);
const DARKER = new Set(['escuro', 'escura', 'dark', 'profundo', 'profunda']);

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Mistura `hex` com `target` (0 = só hex, 1 = só target). Só para cores sólidas. */
function mix(hex: string, target: [number, number, number], amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return `#${channels.map((c, i) => Math.round(c + (target[i]! - c) * amount).toString(16).padStart(2, '0')).join('')}`;
}

const expandHex = (hex: string) => (hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex);

export function filamentColor(name: string): FilamentColor {
  const text = normalize(name);

  // Quem digitar um código ("#ff8800") escolhe a cor exata.
  const hex = /#([0-9a-f]{6}|[0-9a-f]{3})\b/.exec(text);
  if (hex) return { css: `#${expandHex(hex[1]!)}`, known: true };

  const tokens = text.split(/[^a-z0-9]+/).filter(Boolean);
  let best: Entry | undefined;
  for (const token of tokens) {
    const entry = CATALOG.find((e) => e.words.includes(token));
    if (entry && (!best || (entry.specific && !best.specific))) best = entry;
  }
  if (!best) return { css: '', known: false };

  if (best.css.startsWith('#')) {
    if (tokens.some((t) => LIGHTER.has(t))) return { css: mix(best.css, [255, 255, 255], 0.4), known: true };
    if (tokens.some((t) => DARKER.has(t))) return { css: mix(best.css, [0, 0, 0], 0.4), known: true };
  }
  return { css: best.css, known: true };
}
