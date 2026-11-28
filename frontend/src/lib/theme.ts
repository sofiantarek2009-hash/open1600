export type ThemeSetting = "system" | "light" | "dark";

const STORAGE_KEY = "color-scheme";

export function getStoredTheme(): ThemeSetting {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "light" || val === "dark") return val;
  } catch {
    // ignore storage blocked
  }
  return "system";
}

export function getSystemTheme(): "light" | "dark" {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyThemeSetting(setting: ThemeSetting): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (setting === "system") {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    if (meta) meta.content = "light dark";
  } else {
    try {
      localStorage.setItem(STORAGE_KEY, setting);
    } catch {
      // ignore
    }
    if (meta) meta.content = setting;
  }
}

export function syncThemeFromStorage(): ThemeSetting {
  const stored = getStoredTheme();
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = stored === "system" ? "light dark" : stored;
  }
  return stored;
}
