export type CardThemeId =
  | "classic"
  | "dark"
  | "radical"
  | "tokyonight"
  | "react"
  | "receipt"
  | "forest"
  | "paper";

export interface CardTheme {
  id: CardThemeId;
  label: string;
  bg: string;
  cardBg: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  barBg: string;
  ring: string;
  streakNum: string;
  fire: string;
  line: string;
  isDark?: boolean;
}

export const CARD_THEMES: Record<CardThemeId, CardTheme> = {
  classic: {
    id: "classic",
    label: "Light",
    bg: "#ffffff",
    cardBg: "#ffffff",
    border: "#e5e7eb",
    text: "#111827",
    muted: "#4b5563",
    accent: "#16a34a",
    accentSoft: "#dcfce7",
    barBg: "#f3f4f6",
    ring: "#16a34a",
    streakNum: "#d97706",
    fire: "#16a34a",
    line: "#16a34a",
  },
  dark: {
    id: "dark",
    label: "GitHub Dark",
    bg: "#0d1117",
    cardBg: "#0d1117",
    border: "#30363d",
    text: "#ffffff",
    muted: "#8b949e",
    accent: "#22c55e",
    accentSoft: "#163020",
    barBg: "#21262d",
    ring: "#22c55e",
    streakNum: "#eab308",
    fire: "#22c55e",
    line: "#58a6ff",
    isDark: true,
  },
  radical: {
    id: "radical",
    label: "Radical",
    bg: "#141321",
    cardBg: "#141321",
    border: "#2a2740",
    text: "#a9fef7",
    muted: "#9de8e1",
    accent: "#fe428e",
    accentSoft: "#2d1a2e",
    barBg: "#252338",
    ring: "#fe428e",
    streakNum: "#f8d847",
    fire: "#fe428e",
    line: "#fe428e",
    isDark: true,
  },
  tokyonight: {
    id: "tokyonight",
    label: "Tokyo Night",
    bg: "#1a1b27",
    cardBg: "#1a1b27",
    border: "#2f334d",
    text: "#70a5fd",
    muted: "#38bdae",
    accent: "#bf91f3",
    accentSoft: "#27233f",
    barBg: "#24283b",
    ring: "#bf91f3",
    streakNum: "#e0e7ff",
    fire: "#bf91f3",
    line: "#7c3aed",
    isDark: true,
  },
  react: {
    id: "react",
    label: "React",
    bg: "#20232a",
    cardBg: "#20232a",
    border: "#323842",
    text: "#ffffff",
    muted: "#d1d5db",
    accent: "#61dafb",
    accentSoft: "#1c333c",
    barBg: "#2d323c",
    ring: "#61dafb",
    streakNum: "#ffffff",
    fire: "#61dafb",
    line: "#61dafb",
    isDark: true,
  },
  receipt: {
    id: "receipt",
    label: "Receipt",
    bg: "#fcfcfa",
    cardBg: "#fcfcfa",
    border: "#111111",
    text: "#111111",
    muted: "#525252",
    accent: "#16a34a",
    accentSoft: "#e7f5ec",
    barBg: "#ecece8",
    ring: "#111111",
    streakNum: "#16a34a",
    fire: "#16a34a",
    line: "#111111",
  },
  forest: {
    id: "forest",
    label: "Mono Green",
    bg: "#f7fdf9",
    cardBg: "#f7fdf9",
    border: "#86efac",
    text: "#052e16",
    muted: "#166534",
    accent: "#15803d",
    accentSoft: "#bbf7d0",
    barBg: "#dcfce7",
    ring: "#15803d",
    streakNum: "#052e16",
    fire: "#15803d",
    line: "#15803d",
  },
  paper: {
    id: "paper",
    label: "Warm Paper",
    bg: "#fafaf9",
    cardBg: "#fafaf9",
    border: "#d6d3d1",
    text: "#1c1917",
    muted: "#57534e",
    accent: "#16a34a",
    accentSoft: "#dcfce7",
    barBg: "#e7e5e4",
    ring: "#16a34a",
    streakNum: "#1c1917",
    fire: "#16a34a",
    line: "#16a34a",
  },
};

export function resolveCardTheme(name?: string | null): CardTheme {
  if (!name) return CARD_THEMES.dark;
  const key = name.toLowerCase() as CardThemeId;
  return CARD_THEMES[key] ?? CARD_THEMES.dark;
}

export function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return String(num);
}
