import { useEffect, useState } from 'react';
import type { Language } from '../content';

/**
 * Préférences de la console SAER GOLD.
 *
 * Elles sont enregistrées dans le navigateur (aucun compte ni serveur) et
 * partagées entre les pages de la console via un petit magasin observable.
 */

export type ConsoleTheme = 'light' | 'dark';
export type ConsoleDensity = 'comfortable' | 'compact';
export type ClockFormat = '24h' | '12h';

export type ConsoleSettings = {
  /** Langue appliquée à l'ouverture de la vitrine publique. */
  defaultLanguage: Language;
  theme: ConsoleTheme;
  density: ConsoleDensity;
  clock: ClockFormat;
  /** Intervalle d'actualisation de l'état des services, en secondes (0 = désactivée). */
  autoRefreshSeconds: number;
  /** Nombre maximum d'entrées conservées dans le journal local. */
  logRetention: number;
  /** Enregistre les erreurs de l'interface dans le journal. */
  captureErrors: boolean;
};

const STORAGE_KEY = 'saer-gold.console.settings.v1';

export const defaultSettings: ConsoleSettings = {
  defaultLanguage: 'FR',
  theme: 'light',
  density: 'comfortable',
  clock: '24h',
  autoRefreshSeconds: 60,
  logRetention: 200,
  captureErrors: true,
};

export const autoRefreshOptions = [
  { value: 0, label: 'Désactivée' },
  { value: 30, label: 'Toutes les 30 s' },
  { value: 60, label: 'Toutes les 60 s' },
  { value: 300, label: 'Toutes les 5 min' },
];

export const retentionOptions = [
  { value: 100, label: '100 entrées' },
  { value: 200, label: '200 entrées' },
  { value: 500, label: '500 entrées' },
];

const languages: Language[] = ['FR', 'WO', 'EN'];

function normalize(value: unknown): ConsoleSettings {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  return {
    defaultLanguage: languages.includes(raw.defaultLanguage as Language)
      ? (raw.defaultLanguage as Language)
      : defaultSettings.defaultLanguage,
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    density: raw.density === 'compact' ? 'compact' : 'comfortable',
    clock: raw.clock === '12h' ? '12h' : '24h',
    autoRefreshSeconds: autoRefreshOptions.some((option) => option.value === raw.autoRefreshSeconds)
      ? (raw.autoRefreshSeconds as number)
      : defaultSettings.autoRefreshSeconds,
    logRetention: retentionOptions.some((option) => option.value === raw.logRetention)
      ? (raw.logRetention as number)
      : defaultSettings.logRetention,
    captureErrors: raw.captureErrors !== false,
  };
}

function load(): ConsoleSettings {
  if (typeof window === 'undefined') return { ...defaultSettings };
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? normalize(JSON.parse(stored)) : { ...defaultSettings };
  } catch {
    return { ...defaultSettings };
  }
}

let current = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Stockage indisponible : les préférences restent valables pour la session.
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeSettings(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readSettings(): ConsoleSettings {
  return current;
}

export function updateSettings(patch: Partial<ConsoleSettings>): ConsoleSettings {
  current = normalize({ ...current, ...patch });
  persist();
  emit();
  return current;
}

export function resetSettings(): ConsoleSettings {
  current = { ...defaultSettings };
  persist();
  emit();
  return current;
}

export function useConsoleSettings(): ConsoleSettings {
  const [settings, setSettings] = useState<ConsoleSettings>(current);
  useEffect(() => subscribeSettings(() => setSettings(current)), []);
  return settings;
}
