import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FruitArt } from '../../art/FruitArt';
import { CATALOG, customFruitList, getFruit, isCatalogFruit, setCustomFruits } from '../../catalog';
import { searchFruits } from '../../catalog/search';
import { COLOR_FAMILIES, COLOR_LABELS } from '../../catalog/types';
import { db, FORMS, FORM_LABELS, type Form, type LogEntry } from '../../db/db';
import { addCustomFruit } from '../../db/logs';
import { dayChipLabel, recentDays, todayKey } from '../../lib/day';
import { discoveredIds, quickPicks } from '../../state/derive';
import { useLogs } from '../../state/hooks';
import { useLogSheet } from '../../state/ui';
import { formatServings, logFruit, logFruits, removeLog, saveLogEdit } from '../../state/actions';
import { BackIcon, CheckIcon, CloseIcon, MinusIcon, PlusIcon, SearchIcon, StarIcon } from '../../ui/icons';
import { RarityChip } from '../../ui/RarityChip';
import { Sheet } from '../../ui/Sheet';

export { formatServings };

export function LogSheet() {
  const { open, fruitId, editing, close } = useLogSheet();
  return (
    <Sheet open={open} onClose={close} label={editing ? 'Edit log' : 'Log a fruit'}>
      {open && <LogSheetBody key={`${editing?.id ?? 'new'}-${fruitId ?? 'pick'}`} />}
    </Sheet>
  );
}

function LogSheetBody() {
  const { fruitId: preset, editing, close } = useLogSheet();
  const logs = useLogs() ?? [];
  const [fruitId, setFruitId] = useState<string | null>(preset);
  const fruit = fruitId ? getFruit(fruitId) : undefined;

  if (!fruit)
    return (
      <PickStep
        logs={logs}
        onPick={setFruitId}
        onPickMany={(ids, day) => {
          close();
          void logFruits(ids.map((id) => ({ fruitId: id, servings: 1, form: 'fresh', eatenDay: day })));
        }}
      />
    );
  return (
    <DetailsStep
      key={fruit.id}
      fruitId={fruit.id}
      logs={logs}
      onBack={editing || preset ? undefined : () => setFruitId(null)}
      onDone={close}
    />
  );
}

/* ---------------- Step 1: choose a fruit ---------------- */

function PickStep({ logs, onPick, onPickMany }: { logs: LogEntry[]; onPick: (id: string) => void; onPickMany: (ids: string[], day: string) => void }) {
  const [q, setQ] = useState('');
  const [multi, setMulti] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [multiDay, setMultiDay] = useState(todayKey());
  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const discovered = useMemo(() => discoveredIds(logs), [logs]);
  const picks = useMemo(() => quickPicks(logs), [logs]);
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const customs = customFruitList().filter((f) => f.name.toLowerCase().includes(term));
    return [...searchFruits(q, 24), ...customs];
  }, [q]);
  const list = q.trim() ? results.map((f) => f.id) : picks;
  const [color, setColor] = useState<string>('');
  const [creating, setCreating] = useState(false);

  async function createCustom() {
    if (creating) return;
    setCreating(true);
    const c = await addCustomFruit(q, color || undefined);
    setCustomFruits([...(await db.customFruits.toArray())]);
    onPick(c.id);
  }

  return (
    <div className="flex min-h-[60dvh] flex-col px-4 pt-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">What did you eat?</h2>
        <button
          type="button"
          aria-pressed={multi}
          onClick={() => {
            setMulti(!multi);
            setSelected([]);
          }}
          className={`min-h-11 shrink-0 rounded-full border px-3 text-sm font-semibold ${multi ? 'border-leaf bg-leaf-soft text-ink' : 'border-line text-ink-2'}`}
        >
          <span className="inline-flex items-center gap-1">
            {multi && <CheckIcon className="size-3.5" />}
            Pick several
          </span>
        </button>
      </div>
      <label className="mt-3 flex items-center gap-2 rounded-2xl border border-line bg-bg px-3 focus-within:border-primary">
        <span className="text-ink-2">
          <SearchIcon />
        </span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${CATALOG.length} fruits`}
          aria-label="Search fruits"
          className="min-h-12 w-full bg-transparent text-base outline-none placeholder:text-ink-2 focus-visible:outline-none"
          enterKeyHint="search"
          autoComplete="off"
        />
        {q && (
          <button type="button" className="grid min-h-11 min-w-11 place-items-center text-ink-2" onClick={() => setQ('')} aria-label="Clear search">
            <CloseIcon />
          </button>
        )}
      </label>
      <p className="mt-4 mb-2 text-xs font-bold uppercase tracking-wide text-ink-2">
        {q.trim() ? `${results.length} match${results.length === 1 ? '' : 'es'}` : multi ? 'Tap every fruit you had' : 'Your usual fruits'}
      </p>
      {q.trim() && results.length === 0 && !multi ? (
        <div className="py-4">
          <p className="text-center text-ink-2">No fruit called “{q.trim()}” in the Atlas yet.</p>
          {q.trim().length >= 2 && (
            <div className="mt-4 rounded-3xl border border-line bg-bg p-4">
              <p className="font-display font-semibold">Add “{q.trim()}” as your own fruit?</p>
              <p className="mt-0.5 text-sm text-ink-2">It’s saved to your log but doesn’t count toward completion.</p>
              <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Colour">
                {COLOR_FAMILIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={color === c}
                    onClick={() => setColor(color === c ? '' : c)}
                    className={`min-h-11 rounded-full border px-3 text-sm font-semibold ${color === c ? 'border-primary bg-primary-soft' : 'border-line bg-surface text-ink-2'}`}
                  >
                    {COLOR_LABELS[c]}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => void createCustom()} disabled={creating} className="mt-3 min-h-12 w-full rounded-2xl bg-primary font-display font-semibold text-primary-ink disabled:opacity-60">
                Add “{q.trim()}”
              </button>
            </div>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-4 gap-2 overflow-y-auto pb-4" aria-label="Fruits">
          {list.map((id) => {
            const f = getFruit(id);
            if (!f) return null;
            const isNew = isCatalogFruit(id) && !discovered.has(id);
            const on = selected.includes(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => (multi ? toggle(id) : onPick(id))}
                  aria-pressed={multi ? on : undefined}
                  className={`relative flex w-full flex-col items-center rounded-2xl border-2 p-1.5 active:bg-surface-2 ${on ? 'border-leaf bg-leaf-soft' : 'border-transparent'}`}
                  aria-label={`${f.name}${isNew ? ', new to your Atlas' : ''}`}
                >
                  <div className={`size-14 ${isNew ? 'shimmer' : ''}`}>
                    <FruitArt art={f.art} silhouette={isNew} />
                  </div>
                  <span className="mt-0.5 line-clamp-2 w-full text-center text-[12px] leading-tight font-semibold">{f.name}</span>
                  {isNew && !on && (
                    <span className="absolute top-0.5 right-0.5 rounded-full bg-gold-soft px-1.5 text-xs leading-5 font-bold text-gold" aria-hidden>
                      New
                    </span>
                  )}
                  {on && (
                    <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-leaf text-surface" aria-hidden>
                      <CheckIcon className="size-3" />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {multi && (
        <div className="sticky bottom-0 -mx-4 mt-auto border-t border-line bg-surface px-4 pt-3 pb-2">
          <div className="scroll-fade-x -mx-4 flex gap-1.5 overflow-x-auto px-4" role="radiogroup" aria-label="When">
            {recentDays(3).map((d) => (
              <button key={d} type="button" role="radio" aria-checked={multiDay === d} onClick={() => setMultiDay(d)} className={`min-h-11 shrink-0 rounded-full border px-3 text-sm font-semibold ${multiDay === d ? 'border-primary bg-primary-soft' : 'border-line text-ink-2'}`}>
                {dayChipLabel(d)}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={selected.length === 0}
            onClick={() => onPickMany(selected, multiDay)}
            className="mt-2 min-h-14 w-full rounded-2xl bg-primary font-display text-lg font-semibold text-primary-ink shadow-card disabled:opacity-50"
          >
            {selected.length ? `Add ${selected.length} fruit${selected.length === 1 ? '' : 's'}` : 'Tap fruits to add them'}
          </button>
          <p className="mt-1 text-center text-xs text-ink-2">1 fresh serving each. Edit any of them afterwards.</p>
        </div>
      )}
    </div>
  );
}

/* ---------------- Step 2: servings, form, day ---------------- */

function DetailsStep({
  fruitId,
  logs,
  onBack,
  onDone,
}: {
  fruitId: string;
  logs: LogEntry[];
  onBack?: () => void;
  onDone: () => void;
}) {
  const { editing } = useLogSheet();
  const fruit = getFruit(fruitId)!;
  const [servings, setServings] = useState(editing?.servings || 1);
  const [form, setForm] = useState<Form>(editing?.form ?? 'fresh');
  const [day, setDay] = useState(editing?.eatenDay ?? todayKey());
  const [rating, setRating] = useState(editing?.rating ?? 0);
  const [note, setNote] = useState(editing?.note ?? '');
  const [extras, setExtras] = useState(Boolean(editing?.rating || editing?.note));
  const [busy, setBusy] = useState(false);
  const days = useMemo(() => {
    const d = recentDays(7);
    if (editing && !d.includes(editing.eatenDay)) d.push(editing.eatenDay);
    return d;
  }, [editing]);
  const isNew = !editing && isCatalogFruit(fruitId) && !discoveredIds(logs).has(fruitId);
  const heading = useRef<HTMLHeadingElement>(null);
  // Arriving from the fruit list: move focus to the fruit, so screen readers don't fall back to the page.
  const cameFromList = !!onBack;
  useEffect(() => {
    if (cameFromList) heading.current?.focus({ preventScroll: true });
  }, [cameFromList]);

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      const cleanNote = note.trim().slice(0, 140);
      if (editing) {
        const ok = await saveLogEdit(editing, { servings, form, eatenDay: day, rating: rating || undefined, note: cleanNote || undefined });
        if (!ok) return;
      } else {
        onDone();
        await logFruit({ fruitId, servings, form, eatenDay: day, ...(rating ? { rating } : {}), ...(cleanNote ? { note: cleanNote } : {}) });
        return;
      }
      onDone();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editing) return;
    const ok = await removeLog(editing);
    if (ok) onDone();
  }

  return (
    <div className="flex flex-col px-4 pt-2">
      <div className="flex items-center justify-between">
        {onBack ? (
          <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1 pr-3 text-sm font-semibold text-ink-2">
            <BackIcon />
            All fruits
          </button>
        ) : (
          <span />
        )}
        {isNew && <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-bold text-gold">New to your Atlas</span>}
      </div>

      <div className="mt-1 flex items-center gap-4">
        <div className={`size-24 shrink-0 ${isNew ? 'shimmer' : ''}`}>
          <FruitArt art={fruit.art} silhouette={isNew} title={isNew ? `${fruit.name}, not discovered yet` : fruit.name} />
        </div>
        <div className="min-w-0">
          <h2 ref={heading} tabIndex={-1} className="font-display text-2xl leading-tight font-semibold outline-none">
            {fruit.name}
          </h2>
          <div className="mt-1">
            {fruit.custom ? <span className="rounded-full border border-line px-2 text-xs leading-6 font-semibold text-ink-2">Your own fruit</span> : <RarityChip rarity={fruit.rarity} />}
          </div>
        </div>
      </div>

      <fieldset className="mt-5 min-w-0">
        <legend className="text-xs font-bold uppercase tracking-wide text-ink-2">Servings</legend>
        <div className="mt-2 flex items-center gap-3">
          <StepButton label="Fewer servings" disabled={servings <= 0.5} onClick={() => setServings((s) => Math.max(0.5, s - 0.5))}>
            <MinusIcon className="size-5" />
          </StepButton>
          <output aria-live="polite" className="min-w-14 text-center font-display text-3xl font-semibold" aria-label={`${servings} servings`}>
            {formatServings(servings)}
          </output>
          <StepButton label="More servings" disabled={servings >= 5} onClick={() => setServings((s) => Math.min(5, s + 0.5))}>
            <PlusIcon className="size-5" />
          </StepButton>
          <p className="ml-1 text-xs leading-snug text-ink-2">1 serving ≈ one medium fruit or a handful of berries</p>
        </div>
      </fieldset>

      <ChipGroup label="Form" value={form} onChange={setForm} options={FORMS.map((f) => ({ value: f, label: FORM_LABELS[f] }))} />
      <ChipGroup label="When" value={day} onChange={setDay} options={days.map((d) => ({ value: d, label: dayChipLabel(d) }))} />

      {extras ? (
        <fieldset className="mt-4 min-w-0">
          <legend className="text-xs font-bold uppercase tracking-wide text-ink-2">How was it?</legend>
          <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Taste rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n === 1 ? '' : 's'}`}
                onClick={() => setRating(rating === n ? 0 : n)}
                className={`grid size-11 place-items-center ${n <= rating ? 'text-gold' : 'text-ink-2'}`}
              >
                <StarIcon filled={n <= rating} />
              </button>
            ))}
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 140))}
            placeholder="A note for future you (optional)"
            aria-label="Note"
            className="mt-2 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary focus-visible:outline-none"
          />
        </fieldset>
      ) : (
        <button type="button" onClick={() => setExtras(true)} className="mt-3 min-h-11 self-start text-sm font-semibold text-primary">
          + Rate it or add a note
        </button>
      )}

      <div className="mt-6 flex gap-3 pb-2">
        {editing && (
          <button
            type="button"
            onClick={remove}
            className="min-h-14 rounded-2xl border border-line px-5 font-display font-semibold text-ink-2"
          >
            Delete
          </button>
        )}
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          data-autofocus
          className="min-h-14 flex-1 rounded-2xl bg-primary font-display text-lg font-semibold text-primary-ink shadow-card active:scale-[0.98] disabled:opacity-60"
        >
          {editing ? 'Save' : `Add ${fruit.name}`}
        </button>
      </div>
    </div>
  );
}

function StepButton({ children, label, disabled, onClick }: { children: ReactNode; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-12 shrink-0 place-items-center rounded-full border border-line bg-bg disabled:opacity-35"
    >
      {children}
    </button>
  );
}

function ChipGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    // min-w-0: a fieldset otherwise refuses to shrink below its content, so the row could never scroll.
    <fieldset className="mt-4 min-w-0">
      <legend className="text-xs font-bold uppercase tracking-wide text-ink-2">{label}</legend>
      <div className="scroll-fade-x -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1" role="radiogroup" aria-label={label}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${
                on ? 'border-primary bg-primary-soft text-ink' : 'border-line bg-bg text-ink-2'
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
