import { contactConfig } from '../content';

/**
 * Contrôles d'état exécutés depuis le navigateur du visiteur.
 *
 * - `application` : la vitrine, l'API si elle est déclarée, le stockage local.
 * - `external` : les connexions réellement utilisées par le site (WhatsApp,
 *   réseaux sociaux, polices Google, fond de carte).
 *
 * Un service non configuré est signalé « À configurer », jamais comme une
 * panne. Les sondes réseau sont volontairement tolérantes : un navigateur
 * peut bloquer une requête sans que le service soit hors ligne.
 */

export type CheckStatus = 'operational' | 'attention' | 'offline';
export type CheckGroup = 'application' | 'external';

export type ServiceCheck = {
  id: string;
  name: string;
  description: string;
  group: CheckGroup;
  status: CheckStatus;
  detail: string;
  latencyMs?: number;
};

export type StatusSnapshot = {
  at: string;
  status: CheckStatus;
};

export const statusLabels: Record<CheckStatus, string> = {
  operational: 'Opérationnel',
  attention: 'À configurer',
  offline: 'Hors ligne',
};

const HISTORY_KEY = 'saer-gold.console.status.v1';
const HISTORY_LIMIT = 24;
const PROBE_TIMEOUT = 4000;

async function withTimeout<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT);
  try {
    return await task(controller.signal);
  } finally {
    window.clearTimeout(timer);
  }
}

/** Mesure la latence d'une requête réseau sans lire la réponse (opaque). */
async function probe(url: string): Promise<number> {
  const started = performance.now();
  await withTimeout((signal) =>
    fetch(url, { mode: 'no-cors', cache: 'no-store', signal }),
  );
  return Math.round(performance.now() - started);
}

async function checkSite(): Promise<ServiceCheck> {
  const base = import.meta.env.BASE_URL || '/';
  const started = performance.now();
  try {
    const response = await withTimeout((signal) =>
      fetch(base, { cache: 'no-store', signal }),
    );
    const latencyMs = Math.round(performance.now() - started);
    return {
      id: 'site',
      name: 'Vitrine SAER GOLD',
      description: 'Pages publiques servies aux visiteurs',
      group: 'application',
      status: response.ok ? 'operational' : 'attention',
      detail: response.ok ? `Réponse HTTP ${response.status}` : `Réponse HTTP ${response.status}`,
      latencyMs,
    };
  } catch {
    return {
      id: 'site',
      name: 'Vitrine SAER GOLD',
      description: 'Pages publiques servies aux visiteurs',
      group: 'application',
      status: 'offline',
      detail: 'Aucune réponse du serveur',
    };
  }
}

async function checkApi(): Promise<ServiceCheck> {
  const base = import.meta.env.VITE_API_URL;
  const common = {
    id: 'api',
    name: 'API applicative',
    description: 'Service Express du monorepo (/api/healthz)',
    group: 'application' as const,
  };
  if (!base) {
    return {
      ...common,
      status: 'attention',
      detail: 'VITE_API_URL non défini — API non surveillée',
    };
  }
  const started = performance.now();
  try {
    const response = await withTimeout((signal) =>
      fetch(`${base.replace(/\/$/, '')}/api/healthz`, { cache: 'no-store', signal }),
    );
    const latencyMs = Math.round(performance.now() - started);
    return {
      ...common,
      status: response.ok ? 'operational' : 'offline',
      detail: response.ok ? 'Contrôle de santé accepté' : `Réponse HTTP ${response.status}`,
      latencyMs,
    };
  } catch {
    return { ...common, status: 'offline', detail: 'Aucune réponse du service' };
  }
}

function checkStorage(): ServiceCheck {
  const common = {
    id: 'storage',
    name: 'Stockage local',
    description: 'Préférences et journal conservés dans ce navigateur',
    group: 'application' as const,
  };
  try {
    const key = 'saer-gold.console.probe';
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    return { ...common, status: 'operational', detail: 'Lecture et écriture disponibles' };
  } catch {
    return { ...common, status: 'offline', detail: 'Stockage local indisponible ou saturé' };
  }
}

function checkWhatsApp(): ServiceCheck {
  const configured = Boolean(contactConfig.whatsappNumber.trim());
  return {
    id: 'whatsapp',
    name: 'Commande WhatsApp',
    description: 'Lien de commande affiché sur le catalogue',
    group: 'external',
    status: configured ? 'operational' : 'attention',
    detail: configured ? 'Numéro officiel configuré' : 'Numéro officiel non renseigné',
  };
}

function checkSocials(): ServiceCheck {
  const links = contactConfig.socials;
  const valid = links.filter((link) => /^https:\/\//.test(link.url)).length;
  return {
    id: 'socials',
    name: 'Réseaux sociaux',
    description: 'Instagram, Facebook et TikTok de la maison',
    group: 'external',
    status: valid === links.length && links.length > 0 ? 'operational' : 'attention',
    detail: `${valid} sur ${links.length} lien(s) configuré(s)`,
  };
}

async function checkFonts(): Promise<ServiceCheck> {
  const common = {
    id: 'fonts',
    name: 'Polices Google Fonts',
    description: 'Typographies Italiana et DM Sans du site',
    group: 'external' as const,
  };
  try {
    const latencyMs = await probe(
      'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400&display=swap',
    );
    return { ...common, status: 'operational', detail: 'CDN joignable', latencyMs };
  } catch {
    return {
      ...common,
      status: 'offline',
      detail: 'CDN injoignable — typographies de secours utilisées',
    };
  }
}

async function checkMaps(): Promise<ServiceCheck> {
  const common = {
    id: 'maps',
    name: 'Fond de carte Google Maps',
    description: 'Carte affichée sur la page Contact',
    group: 'external' as const,
  };
  try {
    const latencyMs = await probe(contactConfig.mapsSearchUrl);
    return { ...common, status: 'operational', detail: 'Carte joignable', latencyMs };
  } catch {
    return { ...common, status: 'offline', detail: 'Carte injoignable depuis ce navigateur' };
  }
}

export async function runServiceChecks(): Promise<ServiceCheck[]> {
  return Promise.all([
    checkSite(),
    checkApi(),
    checkStorage(),
    checkWhatsApp(),
    checkSocials(),
    checkFonts(),
    checkMaps(),
  ]);
}

export type CheckSummary = {
  status: CheckStatus;
  operational: number;
  attention: number;
  offline: number;
  total: number;
};

export function summarizeChecks(checks: ServiceCheck[]): CheckSummary {
  const offline = checks.filter((check) => check.status === 'offline').length;
  const attention = checks.filter((check) => check.status === 'attention').length;
  return {
    status: offline > 0 ? 'offline' : attention > 0 ? 'attention' : 'operational',
    operational: checks.length - offline - attention,
    attention,
    offline,
    total: checks.length,
  };
}

export function readStatusHistory(): StatusSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = window.localStorage.getItem(HISTORY_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is StatusSnapshot =>
        Boolean(entry) &&
        typeof entry.at === 'string' &&
        ['operational', 'attention', 'offline'].includes(entry.status),
    );
  } catch {
    return [];
  }
}

export function recordStatusSnapshot(
  status: CheckStatus,
  at = new Date().toISOString(),
): StatusSnapshot[] {
  const next = [...readStatusHistory(), { at, status }].slice(-HISTORY_LIMIT);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // Historique non persistant : la vérification courante reste affichée.
  }
  return next;
}
