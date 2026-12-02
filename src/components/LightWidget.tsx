import { Feather } from 'lucide-react';
import { IS_FRIENDS } from '../edition';
import { dayKey } from '../lib/dates';
import { computeStreak } from '../lib/progress';
import { useStore } from '../state/store';

/** Runs the "Atelier Streak" Scriptable script on the writer's iPhone with today's streak. Only the count and the date leave the page. */
export function widgetUrl(streak: number, day: string): string {
  return `https://open.scriptable.app/run/${encodeURIComponent('Atelier Streak')}?streak=${streak}&day=${day}`;
}

/**
 * "Light my widget": shown once today has at least one answer. It must be a plain link to
 * open.scriptable.app; buttons and scriptable:// links don't leave claude.ai (tested on iPhone, Dec 2026).
 */
export default function LightWidget({ className = 'btn-secondary' }: { className?: string }) {
  const { state } = useStore();
  if (IS_FRIENDS && !state.preferences.streakWidget) return null;
  const now = new Date();
  const today = dayKey(now);
  if (!state.attempts.some((a) => dayKey(a.createdAt) === today)) return null;
  return (
    <a className={className} href={widgetUrl(computeStreak(state.attempts, now), today)} target="_blank" rel="noopener">
      <Feather size={16} /> Light my widget
    </a>
  );
}
