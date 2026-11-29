import type { ComponentType, ReactNode } from 'react';
import type { LucideProps } from 'lucide-react';

export type PillTone = 'ok' | 'warn' | 'bad' | 'neutral';

export function StatusPill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return <span className={`console-pill is-${tone}`}>{children}</span>;
}

export function ConsoleCard({
  eyebrow,
  title,
  action,
  children,
  className = '',
}: {
  eyebrow?: string;
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`console-card ${className}`}>
      {(eyebrow || title || action) && (
        <header className="console-card-head">
          <div>
            {eyebrow && <span className="console-eyebrow">{eyebrow}</span>}
            {title && <h2 className="console-card-title">{title}</h2>}
          </div>
          {action && <div className="console-card-action">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ComponentType<LucideProps>;
}) {
  return (
    <article className="console-stat">
      <div className="console-stat-top">
        <span className="console-eyebrow">{label}</span>
        <Icon size={16} aria-hidden="true" className="console-stat-icon" />
      </div>
      <strong className="console-stat-value">{value}</strong>
      <span className="console-stat-hint">{hint}</span>
    </article>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="console-empty">
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  );
}
