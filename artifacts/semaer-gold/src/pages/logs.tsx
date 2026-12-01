import { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { useMetadata } from '../lib/metadata';
import { ConsoleHeader, ConsoleLayout } from '../components/console/console-layout';
import { EmptyState, StatusPill, type PillTone } from '../components/console/ui';
import {
  clearActivity,
  formatLogDate,
  formatLogTime,
  logLevelLabels,
  recordActivity,
  useActivityLog,
  type ActivityEntry,
  type LogLevel,
} from '../console/activity';
import { useConsoleSettings } from '../console/settings';

const levelTones: Record<LogLevel, PillTone> = {
  info: 'neutral',
  success: 'ok',
  warning: 'warn',
  error: 'bad',
};

const filters: { value: 'all' | LogLevel; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'info', label: 'Information' },
  { value: 'success', label: 'Succès' },
  { value: 'warning', label: 'Avertissement' },
  { value: 'error', label: 'Erreur' },
];

export function LogsPage() {
  useMetadata(
    'Journaux — SAER GOLD',
    'Journal d’activité local de la console SAER GOLD : opérations, avertissements et erreurs.',
  );
  const settings = useConsoleSettings();
  const entries = useActivityLog();
  const [level, setLevel] = useState<'all' | LogLevel>('all');
  const [query, setQuery] = useState('');
  const [confirming, setConfirming] = useState(false);

  const counts = useMemo(() => {
    const base: Record<'all' | LogLevel, number> = {
      all: entries.length,
      info: 0,
      success: 0,
      warning: 0,
      error: 0,
    };
    entries.forEach((entry) => {
      base[entry.level] += 1;
    });
    return base;
  }, [entries]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (level !== 'all' && entry.level !== level) return false;
      if (!needle) return true;
      return `${entry.message} ${entry.source} ${entry.details ?? ''}`
        .toLowerCase()
        .includes(needle);
    });
  }, [entries, level, query]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `saer-gold-journal-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    recordActivity({
      level: 'info',
      source: 'journal',
      message: 'Journal exporté',
      details: `${filtered.length} entrée(s) exportée(s)`,
    });
  };

  const handleClear = () => {
    clearActivity();
    setConfirming(false);
    setLevel('all');
    setQuery('');
  };

  return (
    <ConsoleLayout current="/logs">
      <ConsoleHeader
        eyebrow="Console · Surveillance"
        title="Journaux"
        description="Les événements observés par la console : ouverture, préférences, contrôles de services et erreurs de l’interface. Ce journal est conservé dans ce navigateur."
        actions={
          <>
            <button
              type="button"
              className="console-button is-ghost"
              onClick={handleExport}
              disabled={filtered.length === 0}
            >
              <Download size={14} aria-hidden="true" /> Exporter
            </button>
            <button
              type="button"
              className="console-button is-danger"
              onClick={() => setConfirming(true)}
              disabled={entries.length === 0}
            >
              <Trash2 size={14} aria-hidden="true" /> Effacer
            </button>
          </>
        }
      />

      {confirming && (
        <div className="console-confirm" role="alert">
          <p>
            Effacer les {entries.length} entrées du journal ? Cette action est définitive.
          </p>
          <div className="console-confirm-actions">
            <button type="button" className="console-button is-danger" onClick={handleClear}>
              Confirmer
            </button>
            <button
              type="button"
              className="console-button is-ghost"
              onClick={() => setConfirming(false)}
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      <div className="console-toolbar">
        <div className="console-filters" role="group" aria-label="Filtrer par niveau">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className={`console-chip ${level === filter.value ? 'is-active' : ''}`}
              aria-pressed={level === filter.value}
              onClick={() => setLevel(filter.value)}
            >
              {filter.label}
              <span>{counts[filter.value]}</span>
            </button>
          ))}
        </div>
        <label className="console-search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un événement…"
            aria-label="Rechercher dans le journal"
          />
        </label>
      </div>

      <section className="console-card is-flush" aria-label="Entrées du journal">
        <div className="console-log-head">
          <span className="console-eyebrow">
            {filtered.length} entrée(s) affichée(s) sur {entries.length}
          </span>
          <span className="console-note">
            Rétention : {settings.logRetention} entrées · Fuseau Africa/Dakar
          </span>
        </div>
        {filtered.length > 0 ? (
          <ul className="console-log-list">
            {filtered.map((entry: ActivityEntry) => (
              <li key={entry.id} className="console-log-row">
                <span className="console-log-time">
                  <span>{formatLogDate(entry.at)}</span>
                  <span className="console-log-clock">{formatLogTime(entry.at, settings.clock)}</span>
                </span>
                <StatusPill tone={levelTones[entry.level]}>{logLevelLabels[entry.level]}</StatusPill>
                <span className="console-log-source">{entry.source}</span>
                <div className="console-log-body">
                  <p>{entry.message}</p>
                  {entry.details && <p className="console-log-details">{entry.details}</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="console-log-empty">
            <EmptyState
              title={entries.length ? 'Aucun résultat' : 'Journal vide'}
              description={
                entries.length
                  ? 'Aucune entrée ne correspond au niveau ou à la recherche sélectionnés.'
                  : 'Les prochains événements de la console — contrôles de services, préférences, erreurs — seront consignés ici.'
              }
            />
          </div>
        )}
      </section>
    </ConsoleLayout>
  );
}
