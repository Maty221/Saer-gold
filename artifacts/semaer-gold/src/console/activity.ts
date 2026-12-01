import { useEffect, useState } from 'react';
import { readSettings, type ClockFormat } from './settings';

/**
 * Journal d'activité local de la console.
 *
 * La vitrine est un site statique : il n'y a pas de serveur de journalisation.
 * Les événements enregistrés ici sont ceux réellement observés dans ce
 * navigateur (ouverture de la console, préférences, contrôles de services,
 * erreurs de l'interface). Ils sont conservés dans le stockage local.
 */

export type LogLevel = 'info' | 'success' | 'warning' | 'error';

export type ActivityEntry = {
  id: string;
  at: string;
  level: LogLevel;
  source: string;
  message: string;
  details?: string;
};

const STORAGE_KEY = 'saer-gold.console.activity.v1';
const HARD_LIMIT = 600;
const TIME_ZONE = 'Africa/Dakar';

export const logLevelLabels: Record<LogLevel, string> = {
  info: 'Information',
  success: 'Succès',
  warning: 'Avertissement',
  error: 'Erreur',
};

const levels: LogLevel[] = ['info', 'success', 'warning', 'error'];

function isEntry(value: unknown): value is ActivityEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === 'string' &&
    typeof entry.at === 'string' &&
    typeof entry.source === 'string' &&
    typeof entry.message === 'string' &&
    levels.includes(entry.level as LogLevel)
  );
}

function load(): ActivityEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

let entries = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Quota ou stockage indisponible : le journal reste lisible pour la session.
  }
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeActivity(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function recordActivity(entry: {
  level: LogLevel;
  source: string;
  message: string;
  details?: string;
}): ActivityEntry {
  const next: ActivityEntry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    at: new Date().toISOString(),
    level: entry.level,
    source: entry.source,
    message: entry.message,
    details: entry.details,
  };
  const retention = Math.min(Math.max(readSettings().logRetention, 50), HARD_LIMIT);
  entries = [next, ...entries].slice(0, retention);
  persist();
  emit();
  return next;
}

export function clearActivity() {
  entries = [];
  persist();
  emit();
}

export function useActivityLog(): ActivityEntry[] {
  const [log, setLog] = useState<ActivityEntry[]>(entries);
  useEffect(() => subscribeActivity(() => setLog(entries)), []);
  return log;
}

export function formatLogDate(iso: string): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}

export function formatLogTime(iso: string, clock: ClockFormat): string {
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: clock === '12h',
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}

export function formatClock(iso: string, clock: ClockFormat): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: clock === '12h',
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}
