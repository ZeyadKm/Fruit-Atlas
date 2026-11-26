import { FruitArt } from '../../art/FruitArt';
import { getFruit } from '../../catalog';
import { COLOR_LABELS } from '../../catalog/types';
import { isoWeekKey, shiftDay, weeklyRecap, type EngineInput, type GameState, type WeeklyRecap } from '../../engine';
import { dayHeading, fromDayKey } from '../../lib/day';
import { formatServings } from '../../state/actions';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function weekRangeLabel(r: WeeklyRecap): string {
  const a = fromDayKey(r.days[0]!);
  const b = fromDayKey(r.days[6]!);
  return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MONTHS[b.getMonth()]}` : `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`;
}

/** Recaps for past weeks that had any logs, newest first. */
export function pastRecaps(state: GameState, input: EngineInput, maxWeeks = 26): WeeklyRecap[] {
  const out: WeeklyRecap[] = [];
  for (let i = 1; i <= maxWeeks; i++) {
    const r = weeklyRecap(state, input, isoWeekKey(shiftDay(input.today, -7 * i)));
    if (r.servings > 0) out.push(r);
  }
  return out;
}

export function RecapView({ recap }: { recap: WeeklyRecap }) {
  return (
    <div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <Stat label="servings" value={formatServings(recap.servings)} />
        <Stat label="different fruits" value={recap.distinctFruits} />
        <Stat label="XP earned" value={`+${recap.xp}`} />
      </dl>
      {recap.newDiscoveries.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-semibold">
            {recap.newDiscoveries.length} new discover{recap.newDiscoveries.length === 1 ? 'y' : 'ies'}
          </p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {recap.newDiscoveries.slice(0, 8).map((id) => {
              const f = getFruit(id);
              return f ? (
                <li key={id} className="flex items-center gap-1 rounded-full bg-gold-soft py-0.5 pr-2.5 pl-1 text-sm font-semibold">
                  <span className="size-6">
                    <FruitArt art={f.art} />
                  </span>
                  {f.name}
                </li>
              ) : null;
            })}
          </ul>
        </div>
      )}
      <p className="mt-3 text-sm text-ink-2">
        {recap.colors.length ? `Colours: ${recap.colors.map((c) => COLOR_LABELS[c]).join(', ')} (${recap.colors.length} of 7)` : 'No colours yet'}
        {recap.bestDay ? ` · Best day: ${dayHeading(recap.bestDay.day)} (${formatServings(recap.bestDay.servings)} servings)` : ''}
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-2 py-2.5">
      <dd className="font-display text-xl font-semibold">{value}</dd>
      <dt className="text-xs text-ink-2">{label}</dt>
    </div>
  );
}
