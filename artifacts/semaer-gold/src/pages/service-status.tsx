import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { useMetadata } from '../lib/metadata';
import { ConsoleHeader, ConsoleLayout } from '../components/console/console-layout';
import { ConsoleCard, StatusPill } from '../components/console/ui';
import { formatClock, recordActivity } from '../console/activity';
import { useConsoleSettings } from '../console/settings';
import {
  readStatusHistory,
  recordStatusSnapshot,
  runServiceChecks,
  statusLabels,
  summarizeChecks,
  type CheckStatus,
  type ServiceCheck,
  type StatusSnapshot,
} from '../console/service-checks';

const statusTone = (status: CheckStatus) =>
  status === 'operational' ? 'ok' : status === 'attention' ? 'warn' : 'bad';

const headlines: Record<CheckStatus, string> = {
  operational: 'Tous les services sont opérationnels',
  attention: 'Configuration à compléter',
  offline: 'Perturbations détectées',
};

const groups = [
  { id: 'application' as const, title: 'Services applicatifs', note: 'Vitrine, API déclarée et stockage local.' },
  { id: 'external' as const, title: 'Connexions externes', note: 'WhatsApp, réseaux sociaux, polices et carte.' },
];

export function ServiceStatusPage() {
  useMetadata(
    'État des services — SAER GOLD',
    'Contrôle des services et des connexions externes de la vitrine SAER GOLD.',
  );
  const settings = useConsoleSettings();
  const [checks, setChecks] = useState<ServiceCheck[] | null>(null);
  const [running, setRunning] = useState(false);
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [history, setHistory] = useState<StatusSnapshot[]>(() => readStatusHistory());
  const previousStatus = useRef<CheckStatus | null>(null);

  const run = useCallback(async (reason: 'initial' | 'manual' | 'auto') => {
    setRunning(true);
    const results = await runServiceChecks();
    const summary = summarizeChecks(results);
    const at = new Date().toISOString();
    setChecks(results);
    setLastRun(at);
    setHistory(recordStatusSnapshot(summary.status, at));
    setRunning(false);

    if (reason === 'manual' || previousStatus.current === null || previousStatus.current !== summary.status) {
      recordActivity({
        level:
          summary.status === 'operational'
            ? 'success'
            : summary.status === 'attention'
              ? 'warning'
              : 'error',
        source: 'services',
        message: headlines[summary.status],
        details: `${summary.operational}/${summary.total} contrôle(s) opérationnel(s) · ${summary.attention} à configurer · ${summary.offline} hors ligne`,
      });
    }
    previousStatus.current = summary.status;
  }, []);

  useEffect(() => {
    void run('initial');
  }, [run]);

  useEffect(() => {
    if (settings.autoRefreshSeconds <= 0) return;
    const timer = window.setInterval(() => {
      void run('auto');
    }, settings.autoRefreshSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [settings.autoRefreshSeconds, run]);

  const summary = checks ? summarizeChecks(checks) : null;
  const recentHistory = history.slice(-24);

  return (
    <ConsoleLayout current="/service-status">
      <ConsoleHeader
        eyebrow="Console · Supervision"
        title="État des services"
        description="Vérification, depuis ce navigateur, des services et des connexions externes utilisés par la vitrine. Un service non configuré est signalé comme tel, jamais comme une panne."
        actions={
          <>
            <button
              type="button"
              className="console-button"
              onClick={() => void run('manual')}
              disabled={running}
            >
              <RefreshCw size={14} aria-hidden="true" className={running ? 'is-spinning' : ''} />
              {running ? 'Vérification…' : 'Vérifier maintenant'}
            </button>
            <Link href="/settings" className="console-button is-ghost">
              Paramètres
            </Link>
          </>
        }
      />

      <section className={`console-status-hero is-${summary?.status ?? 'neutral'}`}>
        <div className="console-status-copy">
          <span className="console-eyebrow">État global</span>
          <h2>{summary ? headlines[summary.status] : 'Vérification en cours…'}</h2>
          <p>
            {summary
              ? `${summary.operational} opérationnel(s) · ${summary.attention} à configurer · ${summary.offline} hors ligne`
              : 'Contrôle des services et des connexions externes.'}
          </p>
        </div>
        <div className="console-status-meta">
          {summary && <StatusPill tone={statusTone(summary.status)}>{statusLabels[summary.status]}</StatusPill>}
          <span className="console-note">
            {lastRun
              ? `Dernière vérification : ${formatClock(lastRun, settings.clock)}`
              : 'Aucune vérification terminée'}
          </span>
          <span className="console-note">
            {settings.autoRefreshSeconds > 0
              ? `Actualisation automatique toutes les ${settings.autoRefreshSeconds} s`
              : 'Actualisation automatique désactivée'}
          </span>
        </div>
      </section>

      <ConsoleCard eyebrow="Historique" title="Derniers relevés">
        {recentHistory.length > 0 ? (
          <>
            <div className="console-uptime" aria-label="Historique des derniers relevés">
              {recentHistory.map((snapshot) => (
                <span
                  key={`${snapshot.at}-${snapshot.status}`}
                  className={`console-uptime-bar is-${snapshot.status}`}
                  title={`${formatClock(snapshot.at, settings.clock)} — ${statusLabels[snapshot.status]}`}
                />
              ))}
            </div>
            <div className="console-uptime-legend">
              <span className="console-note">Plus ancien</span>
              <span className="console-note">Plus récent</span>
            </div>
          </>
        ) : (
          <p className="console-note">
            Aucun relevé enregistré. Le premier contrôle apparaîtra ici après la vérification.
          </p>
        )}
      </ConsoleCard>

      {groups.map((group) => {
        const groupChecks = checks?.filter((check) => check.group === group.id) ?? [];
        return (
          <ConsoleCard key={group.id} eyebrow="Contrôles" title={group.title}>
            <p className="console-note">{group.note}</p>
            <ul className="console-service-list">
              {checks === null
                ? [0, 1, 2].map((index) => (
                    <li key={index} className="console-service-row is-loading">
                      <span className="console-service-dot" aria-hidden="true" />
                      <div className="console-service-copy">
                        <span className="console-skeleton" />
                        <span className="console-skeleton is-short" />
                      </div>
                    </li>
                  ))
                : groupChecks.map((check) => (
                    <li key={check.id} className="console-service-row">
                      <span
                        className={`console-service-dot is-${check.status}`}
                        aria-hidden="true"
                      />
                      <div className="console-service-copy">
                        <div className="console-service-title">
                          <strong>{check.name}</strong>
                          <StatusPill tone={statusTone(check.status)}>
                            {statusLabels[check.status]}
                          </StatusPill>
                        </div>
                        <p>{check.description}</p>
                        <p className="console-service-detail">
                          {check.detail}
                          {typeof check.latencyMs === 'number' ? ` · ${check.latencyMs} ms` : ''}
                        </p>
                      </div>
                    </li>
                  ))}
            </ul>
          </ConsoleCard>
        );
      })}

      <p className="console-note console-footnote">
        Les sondes réseau sont exécutées depuis ce navigateur : un pare-feu peut bloquer une
        requête sans que le service soit hors ligne. L’API applicative n’est contrôlée que
        lorsque <code>VITE_API_URL</code> est défini.{' '}
        <Link href="/settings" className="console-link">
          Régler l’actualisation <ArrowUpRight size={12} aria-hidden="true" />
        </Link>
      </p>
    </ConsoleLayout>
  );
}
