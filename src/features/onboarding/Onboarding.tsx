import { AnimatePresence, m } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { FruitArt } from '../../art/FruitArt';
import { CATALOG, CATALOG_SIZE, getFruit } from '../../catalog';
import { searchFruits } from '../../catalog/search';
import type { Hemisphere } from '../../db/db';
import { saveProfile, setBackfill } from '../../db/logs';
import { haptic } from '../../lib/haptics';
import { guessCountry, type Country } from '../../lib/countries';
import { CountryPicker } from '../../ui/CountryPicker';
import { toast } from '../../ui/toast';
import { updateSettings } from '../../state/hooks';
import { CheckIcon } from '../../ui/icons';

export const AVATARS = ['apple', 'banana', 'strawberry', 'orange', 'grape', 'watermelon', 'pineapple', 'mango', 'cherry', 'kiwi', 'peach', 'avocado'];

const SOUTHERN_TZ = /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Tongatapu|Apia|Noumea|Efate)|^America\/(Sao_Paulo|Argentina|Santiago|Montevideo|Asuncion|Lima|La_Paz)|^Africa\/(Johannesburg|Maputo|Harare|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Antananarivo)|^Indian\/(Mauritius|Reunion)/;

export function guessHemisphere(): Hemisphere {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return SOUTHERN_TZ.test(tz) ? 'south' : 'north';
  } catch {
    return 'north';
  }
}

const STEPS = ['welcome', 'you', 'country', 'backfill', 'done'] as const;
type Step = (typeof STEPS)[number];

export function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('welcome');
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]!);
  const guessed = useMemo(() => guessCountry(), []);
  const [country, setCountry] = useState<string | null>(guessed?.code ?? null);
  const [hemisphere, setHemisphere] = useState<Hemisphere>(() => guessed?.hemisphere ?? guessHemisphere());
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  const go = (s: Step) => setStep(s);
  const next = () => go(STEPS[Math.min(STEPS.indexOf(step) + 1, STEPS.length - 1)]!);

  async function finish() {
    if (saving) return;
    setSaving(true);
    await saveProfile({ nickname: nickname.trim() || 'Fruit Friend', avatar, hemisphere, ...(country ? { country } : {}) });
    await setBackfill([...picked]);
    let persisted: boolean | null;
    try {
      persisted = (await navigator.storage?.persist?.()) ?? null;
    } catch {
      persisted = null;
    }
    await updateSettings({ persisted });
    try {
      localStorage.setItem('fa:onboarded', '1');
    } catch {
      /* storage unavailable: the first-paint shell just shows the welcome screen */
    }
    navigate('/', { replace: true });
  }

  const stepIndex = STEPS.indexOf(step);

  return (
    <main className="relative z-10 mx-auto flex min-h-dvh max-w-lg flex-col px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1rem)]">
      <div className="flex h-11 items-center justify-between">
        <div className="flex gap-1.5" aria-label={`Step ${stepIndex + 1} of ${STEPS.length}`} role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={stepIndex + 1}>
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1.5 rounded-full transition-all ${i <= stepIndex ? 'w-6 bg-primary' : 'w-1.5 bg-line'}`} />
          ))}
        </div>
        {step !== 'done' && (
          <button type="button" className="min-h-11 px-2 text-sm font-semibold text-ink-2" onClick={step === 'welcome' ? () => go('done') : next}>
            {step === 'welcome' ? 'Skip setup' : 'Skip'}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.22 }}
          className="flex flex-1 flex-col"
        >
          {step === 'welcome' && <Welcome onNext={next} onRestored={() => navigate('/', { replace: true })} />}
          {step === 'you' && (
            <You nickname={nickname} setNickname={setNickname} avatar={avatar} setAvatar={setAvatar} onNext={next} />
          )}
          {step === 'country' && (
            <CountryStep
              country={country}
              hemisphere={hemisphere}
              suggestion={guessed}
              onCountry={(c) => {
                setCountry(c.code || null);
                if (c.code) setHemisphere(c.hemisphere);
              }}
              onHemisphere={setHemisphere}
              onNext={next}
            />
          )}
          {step === 'backfill' && <Backfill picked={picked} setPicked={setPicked} onNext={next} />}
          {step === 'done' && <Done count={picked.size} picked={picked} onFinish={finish} saving={saving} />}
        </m.div>
      </AnimatePresence>
    </main>
  );
}

function PrimaryButton({ children, onClick, disabled }: { children: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-auto min-h-14 w-full rounded-2xl bg-primary font-display text-lg font-semibold text-primary-ink shadow-card active:scale-[0.98] disabled:opacity-60"
    >
      {children}
    </button>
  );
}

function RestoreLink({ onRestored }: { onRestored: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  async function onFile(f: File | undefined) {
    if (!f) return;
    const { applyImport, parseBackup } = await import('../../db/backup');
    const parsed = parseBackup(await f.text());
    if (!parsed.ok) {
      toast({ title: 'Couldn’t restore', body: parsed.error, duration: 6000 });
      return;
    }
    if (!parsed.backup.profile) {
      toast({ title: 'Couldn’t restore', body: 'This backup has no profile in it.', duration: 6000 });
      return;
    }
    await applyImport(parsed.backup, 'replace');
    toast({ title: `Welcome back, ${parsed.backup.profile.nickname}!`, body: 'Your Atlas is restored.' });
    onRestored();
  }
  return (
    <>
      <button type="button" onClick={() => ref.current?.click()} className="mt-3 min-h-11 w-full text-sm font-semibold text-ink-2">
        Moving phones? Restore from a backup
      </button>
      <input ref={ref} type="file" accept="application/json,.json" className="sr-only" aria-label="Backup file to restore" onChange={(e) => void onFile(e.target.files?.[0])} />
    </>
  );
}

function Welcome({ onNext, onRestored }: { onNext: () => void; onRestored: () => void }) {
  const hero = ['strawberry', 'mango', 'dragon-fruit', 'kiwi', 'banana', 'grape', 'lychee'].map((id) => getFruit(id)).filter(Boolean);
  return (
    <>
      <div className="relative mx-auto mt-8 h-56 w-full max-w-xs" aria-hidden>
        {hero.map((f, i) => {
          const angle = (i / hero.length) * Math.PI * 2 - Math.PI / 2;
          const r = i === 0 ? 0 : 88;
          return (
            <m.div
              key={f!.id}
              className="absolute"
              style={{ left: `calc(50% + ${Math.cos(angle) * r}px - ${i === 0 ? 56 : 36}px)`, top: `calc(50% + ${Math.sin(angle) * r * 0.8}px - ${i === 0 ? 56 : 36}px)` }}
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', delay: 0.08 * i, stiffness: 300, damping: 18 }}
            >
              <div className={i === 0 ? 'size-28' : 'size-[72px]'}>
                <FruitArt art={f!.art} silhouette={i % 3 === 2} />
              </div>
            </m.div>
          );
        })}
      </div>
      <h1 className="mt-8 font-display text-4xl font-semibold leading-tight">
        Every fruit you eat
        <br />
        is a card to collect.
      </h1>
      <p className="mt-3 text-lg text-ink-2">
        Log fruit in a few taps, fill your Atlas, and discover {CATALOG_SIZE} fruits from around the world.
      </p>
      <PrimaryButton onClick={onNext}>Let’s start</PrimaryButton>
      <RestoreLink onRestored={onRestored} />
    </>
  );
}

function You({
  nickname,
  setNickname,
  avatar,
  setAvatar,
  onNext,
}: {
  nickname: string;
  setNickname: (v: string) => void;
  avatar: string;
  setAvatar: (v: string) => void;
  onNext: () => void;
}) {
  return (
    <>
      <h1 className="mt-6 font-display text-3xl font-semibold">What should we call you?</h1>
      <input
        value={nickname}
        onChange={(e) => setNickname(e.target.value.slice(0, 24))}
        placeholder="Fruit Friend"
        aria-label="Nickname"
        className="mt-4 min-h-14 rounded-2xl border border-line bg-surface px-4 text-lg outline-none focus:border-primary"
        autoComplete="nickname"
        enterKeyHint="next"
        onKeyDown={(e) => e.key === 'Enter' && onNext()}
      />
      <h2 className="mt-7 font-display text-lg font-semibold">Pick a buddy</h2>
      <div className="mt-3 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Avatar">
        {AVATARS.map((id) => {
          const f = getFruit(id);
          if (!f) return null;
          const on = id === avatar;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={f.name}
              onClick={() => {
                setAvatar(id);
                haptic(8);
              }}
              className={`aspect-square rounded-2xl border-2 p-2 transition-all ${on ? 'border-primary bg-primary-soft' : 'border-transparent bg-surface'}`}
            >
              <FruitArt art={f.art} />
            </button>
          );
        })}
      </div>
      <div className="h-6" />
      <PrimaryButton onClick={onNext}>Continue</PrimaryButton>
    </>
  );
}

function CountryStep({
  country,
  hemisphere,
  suggestion,
  onCountry,
  onHemisphere,
  onNext,
}: {
  country: string | null;
  hemisphere: Hemisphere;
  suggestion?: Country;
  onCountry: (c: Country) => void;
  onHemisphere: (h: Hemisphere) => void;
  onNext: () => void;
}) {
  return (
    <>
      <h1 className="mt-6 font-display text-3xl font-semibold">Where are you from?</h1>
      <p className="mt-2 text-ink-2">We use it to show what’s in season near you and to suggest fruits from your part of the world.</p>
      <div className="mt-5">
        <CountryPicker country={country} hemisphere={hemisphere} onCountry={onCountry} onHemisphere={onHemisphere} suggestion={suggestion} listClassName="max-h-[38dvh]" />
      </div>
      <div className="h-6" />
      <PrimaryButton onClick={onNext}>Continue</PrimaryButton>
    </>
  );
}

function Backfill({ picked, setPicked, onNext }: { picked: Set<string>; setPicked: (s: Set<string>) => void; onNext: () => void }) {
  const [q, setQ] = useState('');
  const top = useMemo(() => CATALOG.slice(0, 40).map((f) => f.id), []);
  const extra = [...picked].filter((id) => !top.includes(id));
  const shown = q.trim() ? searchFruits(q, 16).map((f) => f.id) : [...top, ...extra];

  function toggle(id: string) {
    const nextSet = new Set(picked);
    if (nextSet.has(id)) nextSet.delete(id);
    else {
      nextSet.add(id);
      haptic(10);
    }
    setPicked(nextSet);
  }

  return (
    <>
      <h1 className="mt-4 font-display text-3xl font-semibold leading-tight">Which of these have you eaten before?</h1>
      <p className="mt-1 text-ink-2">Tap to collect them. They go straight into your Atlas.</p>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search for more"
        aria-label="Search fruits you've eaten"
        className="mt-3 min-h-12 rounded-2xl border border-line bg-surface px-4 outline-none focus:border-primary"
      />
      <ul className="mt-3 grid flex-1 grid-cols-4 content-start gap-2 overflow-y-auto pb-28" aria-label="Fruits">
        {shown.map((id) => {
          const f = getFruit(id);
          if (!f) return null;
          const on = picked.has(id);
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={f.name}
                onClick={() => toggle(id)}
                className={`relative flex w-full flex-col items-center rounded-2xl border-2 p-1.5 transition-colors ${
                  on ? 'border-leaf bg-leaf-soft' : 'border-transparent bg-surface'
                }`}
              >
                <m.div className="size-14" animate={on ? { scale: [1, 1.18, 1] } : { scale: 1 }} transition={{ duration: 0.3 }}>
                  <FruitArt art={f.art} />
                </m.div>
                <span className="mt-0.5 w-full truncate text-center text-[12px] font-semibold">{f.name}</span>
                <AnimatePresence>
                  {on && (
                    <m.span
                      initial={{ scale: 2.2, opacity: 0, rotate: -25 }}
                      animate={{ scale: 1, opacity: 1, rotate: -12 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-leaf text-surface"
                      aria-hidden
                    >
                      <CheckIcon className="size-3.5" />
                    </m.span>
                  )}
                </AnimatePresence>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-lg bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-6 pb-[max(env(safe-area-inset-bottom),1rem)]">
        <PrimaryButton onClick={onNext}>{picked.size ? `Collect ${picked.size} fruit${picked.size === 1 ? '' : 's'}` : 'None yet, continue'}</PrimaryButton>
      </div>
    </>
  );
}

function Done({ count, picked, onFinish, saving }: { count: number; picked: Set<string>; onFinish: () => void; saving: boolean }) {
  const fan = [...picked].slice(0, 5).map((id) => getFruit(id)).filter(Boolean);
  return (
    <>
      <div className="relative mx-auto mt-14 flex h-44 w-64 items-center justify-center" aria-hidden>
        {(fan.length ? fan : [getFruit('apple'), getFruit('banana'), getFruit('orange')].filter(Boolean)).map((f, i, arr) => {
          const mid = (arr.length - 1) / 2;
          return (
            <m.div
              key={f!.id}
              initial={{ y: 60, opacity: 0, rotate: 0 }}
              animate={{ y: Math.abs(i - mid) * 8, opacity: 1, rotate: (i - mid) * 10 }}
              transition={{ type: 'spring', delay: 0.1 * i, stiffness: 260, damping: 20 }}
              className="absolute w-24 rounded-2xl border-2 border-line bg-surface p-2 shadow-card"
              style={{ left: `calc(50% - 48px + ${(i - mid) * 38}px)` }}
            >
              <FruitArt art={f!.art} silhouette={!fan.length} />
            </m.div>
          );
        })}
      </div>
      <h1 className="mt-10 text-center font-display text-3xl font-semibold leading-tight">
        {count > 0 ? `You’ve already discovered ${count} fruit${count === 1 ? '' : 's'}!` : 'Your Atlas is ready.'}
      </h1>
      <p className="mt-2 text-center text-lg text-ink-2">
        {count > 0
          ? `${CATALOG_SIZE - count} more are waiting to be found. Log what you eat to keep collecting.`
          : `${CATALOG_SIZE} fruits are waiting to be found. Your first log starts the collection.`}
      </p>
      <PrimaryButton onClick={onFinish} disabled={saving}>
        Start collecting
      </PrimaryButton>
    </>
  );
}
