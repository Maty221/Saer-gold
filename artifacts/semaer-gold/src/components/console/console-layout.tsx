import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { Activity, ArrowUpRight, LayoutDashboard, ScrollText, SlidersHorizontal } from 'lucide-react';
import { recordActivity } from '../../console/activity';
import { useConsoleSettings } from '../../console/settings';
import '../../console.css';

const navigation = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/settings', label: 'Paramètres', icon: SlidersHorizontal },
  { href: '/logs', label: 'Journaux', icon: ScrollText },
  { href: '/service-status', label: 'État des services', icon: Activity },
];

export function ConsoleLayout({ children, current }: { children: ReactNode; current: string }) {
  const settings = useConsoleSettings();

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem('saer-gold.console.session')) return;
      window.sessionStorage.setItem('saer-gold.console.session', '1');
    } catch {
      // Stockage de session indisponible : on journalise quand même l'ouverture.
    }
    recordActivity({ level: 'info', source: 'console', message: 'Session console ouverte' });
  }, []);

  return (
    <div className="console" data-theme={settings.theme} data-density={settings.density}>
      <aside className="console-sidebar">
        <Link href="/" className="console-brand" aria-label="SAER GOLD — retour à la vitrine">
          <span className="console-brand-name">SAER</span>
          <span className="console-brand-gold">GOLD</span>
          <span className="console-brand-label">Console</span>
        </Link>
        <nav className="console-nav" aria-label="Navigation de la console">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = item.href === current;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`console-nav-link ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="console-sidebar-foot">
          <Link href="/" className="console-back">
            Vitrine du site <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
          <span className="console-env">Dakar · Sénégal</span>
        </div>
      </aside>
      <main className="console-main">
        <div className="console-inner">{children}</div>
      </main>
    </div>
  );
}

export function ConsoleHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="console-page-head">
      <div className="console-page-copy">
        <span className="console-eyebrow">{eyebrow}</span>
        <h1 className="console-title">{title}</h1>
        <p className="console-description">{description}</p>
      </div>
      {actions && <div className="console-page-actions">{actions}</div>}
    </header>
  );
}
