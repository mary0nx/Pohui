import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { seasonFor, type SeasonId } from "@/lib/seasons";
import { cloudGet, cloudSet, onTelegramThemeChange, paintChrome, telegramColorScheme } from "@/lib/telegram";

export type ThemeMode = "system" | "light" | "dark";
// v2: the light cozy theme is the default on first launch; the dark one is opt-in, so the
// earlier "follow Telegram" default (which showed dark to most users) starts again as light.
const STORAGE = "familyos.theme.v2";
// v2: the 2026 redesign re-tuned all palettes; earlier choices start again from coral.
const PALETTE_STORAGE = "familyos.palette.v2";
// "off" hides seasonal decorations (e.g. the December garland); anything else shows them.
const SEASONAL_STORAGE = "familyos.seasonal.v1";

/** Accent palettes; colors live in styles/index.css under [data-palette]. */
export const PALETTES = [
  { id: "coral", label: "Коралл", light: "#f47f70", dark: "#ff8f80" },
  { id: "lavender", label: "Лаванда", light: "#c9b8f7", dark: "#c9b8f7" },
  { id: "mint", label: "Шалфей", light: "#9fc7ae", dark: "#9fc7ae" },
  { id: "lemon", label: "Лимон", light: "#f5d76e", dark: "#f5d76e" },
  { id: "forest", label: "Лес", light: "#315b4c", dark: "#7fc19f" },
  { id: "ocean", label: "Океан", light: "#2f6fb0", dark: "#7fb2e5" },
  { id: "graphite", label: "Графит", light: "#3f3a36", dark: "#d6ccc2" },
] as const;
export type Palette = (typeof PALETTES)[number]["id"];

interface ThemeValue {
  mode: ThemeMode;
  resolved: "light" | "dark";
  setMode: (m: ThemeMode) => void;
  palette: Palette;
  setPalette: (p: Palette) => void;
  /** Seasonal decorations are shown in their season unless switched off. */
  seasonalEnabled: boolean;
  setSeasonalEnabled: (v: boolean) => void;
  /** The decoration shown right now: in season and enabled. */
  season: SeasonId | null;
}

const ThemeContext = createContext<ThemeValue | null>(null);

function systemScheme(): "light" | "dark" {
  const tg = telegramColorScheme();
  if (tg) return tg;
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function isMode(v: string | null): v is ThemeMode {
  return v === "light" || v === "dark" || v === "system";
}

function isPalette(v: string | null): v is Palette {
  return PALETTES.some((p) => p.id === v);
}

function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

function readMode(): ThemeMode {
  const v = readLocal(STORAGE);
  return isMode(v) ? v : "light";
}

function readPalette(): Palette {
  const v = readLocal(PALETTE_STORAGE);
  return isPalette(v) ? v : "coral";
}

function readSeasonal(): boolean {
  return readLocal(SEASONAL_STORAGE) !== "off";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(readMode);
  const [palette, setPaletteState] = useState<Palette>(readPalette);
  const [system, setSystem] = useState<"light" | "dark">(systemScheme);
  const [seasonalEnabled, setSeasonalState] = useState<boolean>(readSeasonal);
  // Checked once per launch: the app is reopened far more often than a season changes.
  const [currentSeason] = useState<SeasonId | null>(() => seasonFor(new Date()));

  useEffect(() => {
    const update = () => setSystem(systemScheme());
    const off = onTelegramThemeChange(update);
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", update);
    return () => {
      off();
      mq?.removeEventListener?.("change", update);
    };
  }, []);

  // The choice made on another device arrives through Telegram CloudStorage.
  useEffect(() => {
    let cancelled = false;
    void Promise.all([cloudGet(STORAGE), cloudGet(PALETTE_STORAGE), cloudGet(SEASONAL_STORAGE)]).then(([m, p, sz]) => {
      if (cancelled) return;
      if (isMode(m)) {
        setModeState(m);
        writeLocal(STORAGE, m);
      }
      if (isPalette(p)) {
        setPaletteState(p);
        writeLocal(PALETTE_STORAGE, p);
      }
      if (sz === "on" || sz === "off") {
        setSeasonalState(sz === "on");
        writeLocal(SEASONAL_STORAGE, sz);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const resolved = mode === "system" ? system : mode;
  const season = seasonalEnabled ? currentSeason : null;

  useEffect(() => {
    const root = document.documentElement;
    if (season) root.dataset.season = season;
    else delete root.dataset.season;
  }, [season]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.palette = palette;
    const bg = getComputedStyle(root).getPropertyValue("--bg").trim() || (resolved === "dark" ? "#16201c" : "#fff7ed");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
    paintChrome(bg);
  }, [resolved, palette]);

  const value = useMemo<ThemeValue>(
    () => ({
      mode,
      resolved,
      palette,
      seasonalEnabled,
      season,
      setSeasonalEnabled: (v) => {
        const stored = v ? "on" : "off";
        setSeasonalState(v);
        writeLocal(SEASONAL_STORAGE, stored);
        cloudSet(SEASONAL_STORAGE, stored);
      },
      setMode: (m) => {
        setModeState(m);
        writeLocal(STORAGE, m);
        cloudSet(STORAGE, m);
      },
      setPalette: (p) => {
        setPaletteState(p);
        writeLocal(PALETTE_STORAGE, p);
        cloudSet(PALETTE_STORAGE, p);
      },
    }),
    [mode, resolved, palette, seasonalEnabled, season],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme outside ThemeProvider");
  return ctx;
}
