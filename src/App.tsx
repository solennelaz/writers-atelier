import { BookA, BookOpen, Feather, Library, LineChart, Menu, NotebookPen, PenLine, Settings as SettingsIcon, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Desk from './pages/Desk';
import Notebook from './pages/Notebook';
import Practice from './pages/Practice';
import Progress from './pages/Progress';
import ReadingLab from './pages/ReadingLab';
import Settings from './pages/Settings';
import Studio from './pages/Studio';
import WordLists from './pages/WordLists';
import YourWriting from './pages/YourWriting';
import { IS_FRIENDS } from './edition';
import { ROUTES, useRoute, type Route } from './state/router';
import { useStore } from './state/store';

const ICONS: Record<Route, typeof Feather> = {
  desk: Feather,
  notebook: NotebookPen,
  words: BookA,
  practice: PenLine,
  studio: BookOpen,
  reading: Library,
  progress: LineChart,
  settings: SettingsIcon,
};

export default function App() {
  const { route, param } = useRoute();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [route]);
  useEffect(() => {
    const label = ROUTES.find((r) => r.id === route)?.label;
    document.title = route === 'desk' ? "The Writer's Atelier" : `${label} · The Writer's Atelier`;
  }, [route]);

  const nav = (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {ROUTES.map(({ id, label }) => {
        const Icon = ICONS[id];
        const active = route === id;
        return (
          <a
            key={id}
            href={`#/${id}`}
            aria-current={active ? 'page' : undefined}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              active ? 'bg-wine-soft/70 font-medium text-wine' : 'text-muted hover:bg-wine-soft/40 hover:text-ink'
            }`}
          >
            <Icon size={16} strokeWidth={1.75} className={active ? 'text-wine' : 'text-muted group-hover:text-ink'} />
            {label}
          </a>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-sheet focus:px-3 focus:py-2">
        Skip to content
      </a>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-rule/70 px-4 py-7 lg:flex">
        <Brand />
        <div className="mt-8">{nav}</div>
        <div className="mt-auto">
          <SaveIndicator />
        </div>
      </aside>
      {/* Mobile top bar */}
      <div style={{ top: 'env(safe-area-inset-top, 0px)' }} className="sticky z-30 flex items-center justify-between border-b border-rule/70 bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
        <Brand compact />
        <button className="btn-ghost p-2" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {menuOpen && (
        <div className="fixed inset-x-0 top-[57px] z-20 border-b border-rule bg-paper px-4 pb-4 pt-2 shadow-card lg:hidden">
          {nav}
          <div className="mt-3 px-3">
            <SaveIndicator />
          </div>
        </div>
      )}
      <main id="main" className="min-w-0 flex-1 px-4 pb-8 pt-3 sm:px-8 sm:pb-20 sm:pt-8 lg:px-14 lg:pt-12">
        <div className="mx-auto max-w-5xl">
          <Notices />
          <div key={route} className="fade-in">
            {route === 'desk' && <Desk />}
            {route === 'notebook' && <Notebook focusId={param} />}
            {route === 'words' && <WordLists listId={param} />}
            {route === 'practice' && <Practice mode={param} />}
            {route === 'studio' && (IS_FRIENDS ? <YourWriting /> : <Studio projectId={param} />)}
            {route === 'reading' && <ReadingLab />}
            {route === 'progress' && <Progress />}
            {route === 'settings' && <Settings />}
          </div>
        </div>
      </main>
    </div>
  );
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <a href="#/desk" className="block leading-tight">
      <span className="eyebrow block">{compact ? '' : IS_FRIENDS ? 'Test version' : 'Private studio'}</span>
      <span className={`font-display italic ${compact ? 'text-xl' : 'mt-1 block text-[1.7rem]'}`}>The Writer’s Atelier</span>
    </a>
  );
}

function SaveIndicator() {
  const { saveStatus, saveError, driver } = useStore();
  const text =
    saveStatus === 'error' ? 'Not saved' : saveStatus === 'saving' ? 'Saving…' : saveStatus === 'saved' ? 'All changes saved' : 'Ready';
  return (
    <div className="text-xs text-muted" role="status" aria-live="polite">
      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${saveStatus === 'error' ? 'bg-wine' : saveStatus === 'saving' ? 'bg-gold animate-pulse' : 'bg-sage'}`} />
        {text}
      </div>
      <div className="mt-0.5 text-muted/80">{driver.label}</div>
      {saveError && <div className="mt-1 text-wine">{saveError}</div>}
    </div>
  );
}

function Notices() {
  const { notices, dismissNotice } = useStore();
  if (!notices.length) return null;
  return (
    <div className="mb-6 space-y-2">
      {notices.map((n, i) => (
        <div key={i} role="alert" className="flex items-start justify-between gap-4 rounded-lg border border-gold/40 bg-gold/10 px-4 py-3 text-sm">
          <span>{n}</span>
          <button className="text-muted hover:text-ink" onClick={() => dismissNotice(i)} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
