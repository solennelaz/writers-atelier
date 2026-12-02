import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { classificationLabel } from '../content/categories';
import { MASTERY_LABELS } from '../lib/scheduler';
import type { Classification } from '../types';

export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-4xl font-medium sm:text-5xl">{title}</h1>
        {children && <div className="mt-2 max-w-2xl text-muted">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

const CLASS_STYLE: Record<Classification, string> = {
  error: 'bg-wine/10 text-wine border-wine/30',
  'non-idiomatic': 'bg-gold/10 text-gold border-gold/40',
  awkward: 'bg-gold/10 text-gold border-gold/30',
  stylistic: 'bg-slate/10 text-slate border-slate/30',
  intentional: 'bg-sage/10 text-sage border-sage/30',
};

export function ClassBadge({ c, note }: { c: Classification; note?: string }) {
  return (
    <span title={note} className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${CLASS_STYLE[c]}`}>
      {classificationLabel(c)}
    </span>
  );
}

export function Chip({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'gold' | 'wine' }) {
  const tones = {
    muted: 'border-rule text-muted',
    gold: 'border-gold/40 text-gold',
    wine: 'border-wine/30 text-wine',
  };
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${tones[tone]}`}>{children}</span>;
}

export function SampleBadge() {
  return (
    <span title="Sample content shipped with the atelier" className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold">
      Sample
    </span>
  );
}

export function MasteryDots({ level }: { level: number }) {
  return (
    <span className="inline-flex items-center gap-1.5" title={MASTERY_LABELS[level]}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= level ? 'bg-gold' : 'bg-rule'}`} />
        ))}
      </span>
      <span className="text-xs text-muted">{MASTERY_LABELS[level]}</span>
    </span>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const f = ref.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const [a, b] = [f[0], f[f.length - 1]];
        if (e.shiftKey && document.activeElement === a) (e.preventDefault(), b.focus());
        else if (!e.shiftKey && document.activeElement === b) (e.preventDefault(), a.focus());
      }
    };
    document.addEventListener('keydown', onKey);
    const first =
      ref.current?.querySelector<HTMLElement>('form input:not([type=checkbox]), form textarea, form select') ??
      ref.current?.querySelector<HTMLElement>('button');
    first?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 backdrop-blur-[2px] sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`card fade-in w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} p-6`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-2xl">{title}</h2>
          <button className="btn-ghost -mr-2 -mt-1 p-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <div className="rule-gold mb-5" />
      <h3 className="text-2xl">{title}</h3>
      {children && <div className="mt-2 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div>
      <div className="font-display text-4xl leading-none">{value}</div>
      <div className="mt-1.5 text-xs uppercase tracking-wider text-muted">{label}</div>
      {hint && <div className="mt-0.5 text-xs text-muted/80">{hint}</div>}
    </div>
  );
}

/** Confirm dialog for destructive actions. */
export function Confirm({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
  requireText,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  requireText?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="text-sm text-muted">{body}</div>
      <form
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (requireText && inputRef.current?.value.trim().toUpperCase() !== requireText) return;
          onConfirm();
          onClose();
        }}
      >
        {requireText && (
          <label className="mb-4 block text-sm">
            Type <strong>{requireText}</strong> to confirm
            <input ref={inputRef} className="input mt-1" autoComplete="off" />
          </label>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn bg-wine text-sheet hover:bg-wine/90 dark:text-paper">
            {confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
