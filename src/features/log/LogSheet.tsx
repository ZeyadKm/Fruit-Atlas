import { useMemo, useState } from 'react';
import { FruitArt } from '../../art/FruitArt';
import { CATALOG_SIZE, getFruit } from '../../catalog';
import { searchFruits } from '../../catalog/search';
import { FORMS, FORM_LABELS, type Form, type LogEntry } from '../../db/db';
import { addLog, deleteLog, restoreLog, updateLog } from '../../db/logs';
import { dayChipLabel, recentDays, todayKey } from '../../lib/day';
import { haptic } from '../../lib/haptics';
import { discoveredIds, quickPicks } from '../../state/derive';
import { useLogs } from '../../state/hooks';
import { useLogSheet } from '../../state/ui';
import { RarityChip } from '../../ui/RarityChip';
import { Sheet } from '../../ui/Sheet';
import { toast } from '../../ui/toast';

export function formatServings(n: number): string {
  const whole = Math.floor(n);
  const half = n - whole >= 0.5;
  if (whole === 0) return half ? '½' : '0';
  return `${whole}${half ? '½' : ''}`;
}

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

  if (!fruit) return <PickStep logs={logs} onPick={setFruitId} />;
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

function PickStep({ logs, onPick }: { logs: LogEntry[]; onPick: (id: string) => void }) {
  const [q, setQ] = useState('');
  const discovered = useMemo(() => discoveredIds(logs), [logs]);
  const picks = useMemo(() => quickPicks(logs), [logs]);
  const results = useMemo(() => searchFruits(q, 24), [q]);
  const list = q.trim() ? results.map((f) => f.id) : picks;

  return (
    <div className="flex min-h-[60dvh] flex-col px-4 pt-3">
      <h2 className="font-display text-xl font-semibold">What did you eat?</h2>
      <label className="mt-3 flex items-center gap-2 rounded-2xl border border-line bg-bg px-3 focus-within:border-primary">
        <span aria-hidden className="text-ink-2">⌕</span>
        <input
          data-autofocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search 130+ fruits"
          aria-label="Search fruits"
          className="min-h-12 w-full bg-transparent text-base outline-none placeholder:text-ink-2 focus-visible:outline-none"
          enterKeyHint="search"
          autoComplete="off"
        />
        {q && (
          <button type="button" className="min-h-11 px-2 text-sm text-ink-2" onClick={() => setQ('')} aria-label="Clear search">
            ✕
          </button>
        )}
      </label>
      <p className="mt-4 mb-2 text-xs font-bold uppercase tracking-wide text-ink-2">
        {q.trim() ? `${results.length} match${results.length === 1 ? '' : 'es'}` : 'Your usual fruits'}
      </p>
      {q.trim() && results.length === 0 ? (
        <p className="py-8 text-center text-ink-2">No fruit called “{q}” yet. Try another spelling.</p>
      ) : (
        <ul className="grid grid-cols-4 gap-2 overflow-y-auto pb-4" aria-label="Fruits">
          {list.map((id) => {
            const f = getFruit(id);
            if (!f) return null;
            const isNew = !discovered.has(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onPick(id)}
                  className="relative flex w-full flex-col items-center rounded-2xl p-1.5 active:bg-surface-2"
                  aria-label={`${f.name}${isNew ? ', new to your Atlas' : ''}`}
                >
                  <div className="size-14">
                    <FruitArt art={f.art} />
                  </div>
                  <span className="mt-0.5 w-full truncate text-center text-[12px] font-semibold leading-tight">{f.name}</span>
                  {isNew && (
                    <span className="absolute top-0.5 right-0.5 rounded-full bg-gold-soft px-1.5 text-[10px] font-bold text-gold">
                      NEW
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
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
  const [busy, setBusy] = useState(false);
  const days = useMemo(() => {
    const d = recentDays(7);
    if (editing && !d.includes(editing.eatenDay)) d.push(editing.eatenDay);
    return d;
  }, [editing]);
  const isNew = !editing && !discoveredIds(logs).has(fruitId);

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      if (editing) {
        await updateLog(editing.id, { servings, form, eatenDay: day });
        toast({ title: 'Saved', body: `${fruit.name} · ${formatServings(servings)} serving${servings === 1 ? '' : 's'}`, art: fruit.art });
      } else {
        const { isNewDiscovery } = await addLog({ fruitId, servings, form, eatenDay: day });
        if (isNewDiscovery) {
          haptic([18, 40, 18]);
          const count = discoveredIds(logs).size + 1;
          toast({
            tone: 'discovery',
            title: `New discovery! ${fruit.name}`,
            body: `#${count} of ${CATALOG_SIZE} in your Atlas`,
            art: fruit.art,
            duration: 4200,
          });
        } else {
          haptic(12);
          toast({
            title: `${fruit.name} logged`,
            body: `${formatServings(servings)} serving${servings === 1 ? '' : 's'} · ${FORM_LABELS[form].toLowerCase()} · ${dayChipLabel(day).toLowerCase()}`,
            art: fruit.art,
          });
        }
      }
      onDone();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!editing) return;
    const removed = await deleteLog(editing.id);
    onDone();
    if (removed) {
      toast({
        title: `${fruit.name} removed`,
        art: fruit.art,
        duration: 5000,
        action: { label: 'Undo', run: () => void restoreLog(removed) },
      });
    }
  }

  return (
    <div className="flex flex-col px-4 pt-2">
      <div className="flex items-center justify-between">
        {onBack ? (
          <button type="button" onClick={onBack} className="min-h-11 pr-3 text-sm font-semibold text-ink-2">
            ← All fruits
          </button>
        ) : (
          <span />
        )}
        {isNew && <span className="rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-bold text-gold">New to your Atlas</span>}
      </div>

      <div className="mt-1 flex items-center gap-4">
        <div className="size-24 shrink-0">
          <FruitArt art={fruit.art} title={fruit.name} />
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-semibold leading-tight">{fruit.name}</h2>
          <div className="mt-1">
            <RarityChip rarity={fruit.rarity} />
          </div>
        </div>
      </div>

      <fieldset className="mt-5">
        <legend className="text-xs font-bold uppercase tracking-wide text-ink-2">Servings</legend>
        <div className="mt-2 flex items-center gap-3">
          <StepButton label="Fewer servings" disabled={servings <= 0.5} onClick={() => setServings((s) => Math.max(0.5, s - 0.5))}>
            −
          </StepButton>
          <output aria-live="polite" className="min-w-14 text-center font-display text-3xl font-semibold" aria-label={`${servings} servings`}>
            {formatServings(servings)}
          </output>
          <StepButton label="More servings" disabled={servings >= 5} onClick={() => setServings((s) => Math.min(5, s + 0.5))}>
            +
          </StepButton>
          <p className="ml-1 text-xs leading-snug text-ink-2">1 serving ≈ one medium fruit or a handful of berries</p>
        </div>
      </fieldset>

      <ChipGroup label="Form" value={form} onChange={setForm} options={FORMS.map((f) => ({ value: f, label: FORM_LABELS[f] }))} />
      <ChipGroup label="When" value={day} onChange={setDay} options={days.map((d) => ({ value: d, label: dayChipLabel(d) }))} />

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

function StepButton({ children, label, disabled, onClick }: { children: string; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-12 place-items-center rounded-full border border-line bg-bg font-display text-2xl disabled:opacity-35"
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
    <fieldset className="mt-4">
      <legend className="text-xs font-bold uppercase tracking-wide text-ink-2">{label}</legend>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1" role="radiogroup" aria-label={label}>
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
