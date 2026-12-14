"use client";

import { useSyncExternalStore } from "react";
import type { ThemeId } from "@team-sync/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@team-sync/ui";

export const THEMES: Record<ThemeId, string> = {
  obsidian: "Obsidian",
  sagepilot: "Sage",
  cal: "Cal",
  hybrid: "Hybrid",
};

const STORAGE_KEY = "team-sync-theme";
const THEME_EVENT = "team-sync-theme-change";

function isTheme(value: string | null | undefined): value is ThemeId {
  return value !== null && value !== undefined && value in THEMES;
}

function getSnapshot(): ThemeId {
  const value = document.documentElement.dataset.theme;
  return isTheme(value) ? value : "obsidian";
}

function getServerSnapshot(): ThemeId {
  return "obsidian";
}

function subscribe(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function setAppTheme(theme: ThemeId) {
  document.documentElement.dataset.theme = theme;

  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be disabled; the DOM still reflects the choice.
  }

  window.dispatchEvent(new Event(THEME_EVENT));
}

export function useAppTheme(): ThemeId {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function ThemeSwitcher() {
  const theme = useAppTheme();

  return (
    <Select
      value={theme}
      onValueChange={(value) => {
        if (isTheme(value)) setAppTheme(value);
      }}
    >
      <SelectTrigger aria-label="Color theme" className="h-8 w-[104px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(THEMES).map(([value, label]) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
