import { useEffect, useState } from 'react';
import { useMetadata } from '../lib/metadata';
import { ConsoleHeader, ConsoleLayout } from '../components/console/console-layout';
import { ConsoleCard, StatusPill } from '../components/console/ui';
import {
  autoRefreshOptions,
  defaultSettings,
  resetSettings,
  retentionOptions,
  updateSettings,
  useConsoleSettings,
  type ClockFormat,
  type ConsoleDensity,
  type ConsoleSettings,
  type ConsoleTheme,
} from '../console/settings';
import { recordActivity } from '../console/activity';
import type { Language } from '../content';

function SettingRow({
  title,
  description,
  control,
}: {
  title: string;
  description: string;
  control: React.ReactNode;
}) {
  return (
    <div className="console-field">
      <div className="console-field-copy">
        <span className="console-field-label">{title}</span>
        <p>{description}</p>
      </div>
      <div className="console-field-control">{control}</div>
    </div>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="console-segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`console-switch ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span />
    </button>
  );
}

export function SettingsPage() {
  useMetadata(
    'Paramètres — SAER GOLD',
    'Préférences de la console et comportement général de la vitrine SAER GOLD.',
  );
  const settings = useConsoleSettings();
  const [draft, setDraft] = useState<ConsoleSettings>(settings);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  const handleSave = () => {
    const changed = (Object.keys(draft) as (keyof ConsoleSettings)[]).filter(
      (key) => draft[key] !== settings[key],
    );
    updateSettings(draft);
    recordActivity({
      level: 'success',
      source: 'paramètres',
      message: 'Préférences enregistrées',
      details: changed.length
        ? `${changed.length} préférence(s) mise(s) à jour`
        : 'Aucune modification',
    });
    setNotice('Préférences enregistrées dans ce navigateur.');
  };

  const handleReset = () => {
    resetSettings();
    setConfirmReset(false);
    setNotice('Valeurs par défaut rétablies.');
    recordActivity({
      level: 'warning',
      source: 'paramètres',
      message: 'Préférences réinitialisées',
      details: 'Retour aux réglages d’origine de la console',
    });
  };

  return (
    <ConsoleLayout current="/settings">
      <ConsoleHeader
        eyebrow="Console · Configuration"
        title="Paramètres"
        description="Réglez les préférences de la console et le comportement général de la vitrine. Les réglages sont enregistrés dans ce navigateur."
        actions={
          <>
            {dirty && <StatusPill tone="warn">Modifications non enregistrées</StatusPill>}
            <button
              type="button"
              className="console-button"
              onClick={handleSave}
              disabled={!dirty}
            >
              Enregistrer
            </button>
          </>
        }
      />

      {notice && (
        <p className="console-notice" role="status">
          {notice}
        </p>
      )}

      <ConsoleCard eyebrow="Vitrine" title="Langue et affichage public">
        <SettingRow
          title="Langue par défaut"
          description="Appliquée à l’ouverture de la vitrine. La visiteuse ou le visiteur peut toujours changer de langue depuis l’en-tête."
          control={
            <Segmented<Language>
              label="Langue par défaut de la vitrine"
              value={draft.defaultLanguage}
              onChange={(value) => setDraft({ ...draft, defaultLanguage: value })}
              options={[
                { value: 'FR', label: 'Français' },
                { value: 'WO', label: 'Wolof' },
                { value: 'EN', label: 'English' },
              ]}
            />
          }
        />
        <SettingRow
          title="Fuseau horaire"
          description="Horodatage des journaux et des contrôles de services."
          control={<span className="console-readonly">Africa/Dakar · GMT</span>}
        />
      </ConsoleCard>

      <ConsoleCard eyebrow="Console" title="Présentation">
        <SettingRow
          title="Thème"
          description="Apparence claire ou sombre de la console. La vitrine publique n’est pas modifiée."
          control={
            <Segmented<ConsoleTheme>
              label="Thème de la console"
              value={draft.theme}
              onChange={(value) => setDraft({ ...draft, theme: value })}
              options={[
                { value: 'light', label: 'Clair' },
                { value: 'dark', label: 'Sombre' },
              ]}
            />
          }
        />
        <SettingRow
          title="Densité"
          description="Espacement des tableaux et des cartes de la console."
          control={
            <Segmented<ConsoleDensity>
              label="Densité de la console"
              value={draft.density}
              onChange={(value) => setDraft({ ...draft, density: value })}
              options={[
                { value: 'comfortable', label: 'Confortable' },
                { value: 'compact', label: 'Compacte' },
              ]}
            />
          }
        />
      </ConsoleCard>

      <ConsoleCard eyebrow="Surveillance" title="Contrôles et journal">
        <SettingRow
          title="Actualisation de l’état des services"
          description="Fréquence des contrôles automatiques depuis la page État des services."
          control={
            <select
              className="console-select"
              aria-label="Actualisation automatique des services"
              value={draft.autoRefreshSeconds}
              onChange={(event) =>
                setDraft({ ...draft, autoRefreshSeconds: Number(event.target.value) })
              }
            >
              {autoRefreshOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          }
        />
        <SettingRow
          title="Rétention du journal"
          description="Nombre maximum d’entrées conservées dans ce navigateur."
          control={
            <select
              className="console-select"
              aria-label="Rétention du journal"
              value={draft.logRetention}
              onChange={(event) => setDraft({ ...draft, logRetention: Number(event.target.value) })}
            >
              {retentionOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          }
        />
        <SettingRow
          title="Enregistrer les erreurs de l’interface"
          description="Ajoute au journal les erreurs JavaScript et les promesses rejetées observées dans la vitrine."
          control={
            <Toggle
              label="Enregistrer les erreurs de l’interface"
              checked={draft.captureErrors}
              onChange={(value) => setDraft({ ...draft, captureErrors: value })}
            />
          }
        />
        <SettingRow
          title="Format de l’heure"
          description="Affichage des horodatages dans le journal et les contrôles."
          control={
            <Segmented<ClockFormat>
              label="Format de l’heure"
              value={draft.clock}
              onChange={(value) => setDraft({ ...draft, clock: value })}
              options={[
                { value: '24h', label: '24 h' },
                { value: '12h', label: '12 h' },
              ]}
            />
          }
        />
      </ConsoleCard>

      <ConsoleCard eyebrow="Données locales" title="Préférences et journal">
        <p className="console-note">
          La vitrine est un site statique : ces préférences et le journal d’activité restent dans
          le stockage local de ce navigateur. Ils ne sont transmis à aucun serveur et ne suivent
          pas la visiteuse ou le visiteur d’un appareil à l’autre.
        </p>
        <div className="console-reset">
          {confirmReset ? (
            <>
              <span className="console-note">Rétablir tous les réglages d’origine ?</span>
              <button type="button" className="console-button is-danger" onClick={handleReset}>
                Confirmer
              </button>
              <button
                type="button"
                className="console-button is-ghost"
                onClick={() => setConfirmReset(false)}
              >
                Annuler
              </button>
            </>
          ) : (
            <button
              type="button"
              className="console-button is-ghost"
              onClick={() => setConfirmReset(true)}
              disabled={JSON.stringify(settings) === JSON.stringify(defaultSettings)}
            >
              Rétablir les valeurs par défaut
            </button>
          )}
        </div>
      </ConsoleCard>
    </ConsoleLayout>
  );
}
