import { useMemo } from 'react';
import { Link } from 'wouter';
import {
  ArrowUpRight,
  Check,
  Circle,
  Gem,
  Images,
  LayoutGrid,
  MessageCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMetadata } from '../lib/metadata';
import { ConsoleHeader, ConsoleLayout } from '../components/console/console-layout';
import { ConsoleCard, EmptyState, StatTile, StatusPill } from '../components/console/ui';
import { useConsoleSettings } from '../console/settings';
import { formatClock, formatLogDate, formatLogTime, useActivityLog } from '../console/activity';
import {
  catalogueSummary,
  contactSummary,
  readinessItems,
  readinessProgress,
  slotsByCollection,
} from '../console/metrics';
import {
  readStatusHistory,
  statusLabels,
  type CheckStatus,
} from '../console/service-checks';

const statusTone = (status: CheckStatus) =>
  status === 'operational' ? 'ok' : status === 'attention' ? 'warn' : 'bad';

export function DashboardPage() {
  useMetadata(
    'Tableau de bord — SAER GOLD',
    'Vue d’ensemble de la vitrine SAER GOLD : catalogue, contacts, préparation et activité de la console.',
  );
  const settings = useConsoleSettings();
  const activity = useActivityLog();
  const lastSnapshot = useMemo(() => readStatusHistory().slice(-1)[0], []);

  const palette =
    settings.theme === 'dark'
      ? {
          grid: 'rgba(229,209,161,.14)',
          axis: '#A5A19A',
          bar: '#E5D1A1',
          tooltipBg: '#141310',
          tooltipBorder: 'rgba(229,209,161,.18)',
          tooltipInk: '#F4F0E8',
        }
      : {
          grid: 'rgba(9,9,9,.08)',
          axis: '#6F6A61',
          bar: '#8D6D35',
          tooltipBg: '#FBF8F1',
          tooltipBorder: 'rgba(9,9,9,.14)',
          tooltipInk: '#0B0B0B',
        };

  return (
    <ConsoleLayout current="/dashboard">
      <ConsoleHeader
        eyebrow="Console · Vue d’ensemble"
        title="Tableau de bord"
        description="Un résumé de la vitrine et des éléments à compléter avant sa mise en ligne. Les indicateurs sont calculés à partir de la configuration réelle du site."
        actions={
          <>
            <Link href="/service-status" className="console-button">
              État des services <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            <Link href="/logs" className="console-button is-ghost">
              Journaux
            </Link>
          </>
        }
      />

      <div className="console-grid console-grid-kpi">
        <StatTile
          label="Collections actives"
          value={String(catalogueSummary.collections)}
          hint="Familles du catalogue"
          icon={LayoutGrid}
        />
        <StatTile
          label="Créations publiées"
          value={String(catalogueSummary.products)}
          hint={`${catalogueSummary.reservedSlots} emplacements réservés`}
          icon={Gem}
        />
        <StatTile
          label="Photographies officielles"
          value={`${catalogueSummary.photographs}/${catalogueSummary.photographSlots}`}
          hint="Emplacements pourvus"
          icon={Images}
        />
        <StatTile
          label="Canaux de contact"
          value={String(contactSummary.channels)}
          hint={
            contactSummary.whatsappConfigured
              ? 'WhatsApp configuré'
              : 'WhatsApp à configurer'
          }
          icon={MessageCircle}
        />
      </div>

      <div className="console-grid console-grid-split">
        <ConsoleCard eyebrow="Catalogue" title="Emplacements par collection">
          <div className="console-chart">
            <ResponsiveContainer width="100%" height={236}>
              <BarChart
                data={slotsByCollection}
                layout="vertical"
                margin={{ top: 4, right: 18, bottom: 0, left: 0 }}
              >
                <CartesianGrid horizontal={false} stroke={palette.grid} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: palette.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={96}
                  tick={{ fill: palette.axis, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(198,166,107,.12)' }}
                  contentStyle={{
                    background: palette.tooltipBg,
                    border: `1px solid ${palette.tooltipBorder}`,
                    borderRadius: 2,
                    fontSize: 12,
                    color: palette.tooltipInk,
                  }}
                  formatter={(value) => [`${value} emplacement(s)`, 'Réservés']}
                />
                <Bar dataKey="count" fill={palette.bar} barSize={14} radius={[0, 1, 1, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="console-note">
            Emplacements réservés aux futures créations de chaque collection.
          </p>
        </ConsoleCard>

        <ConsoleCard
          eyebrow="Vitrine"
          title="Préparation"
          action={<StatusPill tone={readinessProgress === 100 ? 'ok' : 'warn'}>{readinessProgress}%</StatusPill>}
        >
          <div className="console-meter" role="progressbar" aria-valuenow={readinessProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Préparation de la vitrine">
            <span style={{ width: `${readinessProgress}%` }} />
          </div>
          <ul className="console-checklist">
            {readinessItems.map((item) => (
              <li key={item.id} className={item.done ? 'is-done' : ''}>
                {item.done ? <Check size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
                <span>
                  <strong>{item.label}</strong>
                  <em>{item.detail}</em>
                </span>
              </li>
            ))}
          </ul>
        </ConsoleCard>
      </div>

      <div className="console-grid console-grid-split">
        <ConsoleCard
          eyebrow="Activité"
          title="Derniers événements"
          action={
            <Link href="/logs" className="console-link">
              Tout voir <ArrowUpRight size={12} aria-hidden="true" />
            </Link>
          }
        >
          {activity.length > 0 ? (
            <ul className="console-feed">
              {activity.slice(0, 5).map((entry) => (
                <li key={entry.id}>
                  <span className={`console-feed-dot is-${entry.level}`} aria-hidden="true" />
                  <div>
                    <p>{entry.message}</p>
                    <span>
                      {entry.source} · {formatLogDate(entry.at)} {formatLogTime(entry.at, settings.clock)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Aucune activité enregistrée"
              description="Les événements de la console apparaîtront ici dès la première vérification."
              action={
                <Link href="/service-status" className="console-link">
                  Lancer une vérification <ArrowUpRight size={12} aria-hidden="true" />
                </Link>
              }
            />
          )}
        </ConsoleCard>

        <ConsoleCard eyebrow="Services" title="Dernier contrôle">
          {lastSnapshot ? (
            <div className="console-lastcheck">
              <StatusPill tone={statusTone(lastSnapshot.status)}>
                {statusLabels[lastSnapshot.status]}
              </StatusPill>
              <p>Relevé du {formatClock(lastSnapshot.at, settings.clock)}</p>
            </div>
          ) : (
            <p className="console-note">Aucun contrôle enregistré pour l’instant.</p>
          )}
          <Link href="/service-status" className="console-button is-ghost">
            Ouvrir l’état des services <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
          <p className="console-note">
            Dernière vérification conservée dans ce navigateur, comme les préférences.
          </p>
        </ConsoleCard>
      </div>
    </ConsoleLayout>
  );
}
