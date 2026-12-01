import { useMemo, useState } from 'react';
import { FruitArt } from '../../art/FruitArt';
import { Link } from 'react-router';
import { CATALOG, getFruit } from '../../catalog';
import { searchFruits } from '../../catalog/search';
import { setAvoid, setDailyGoal, setVacation } from '../../db/logs';
import { DEFAULT_DAILY_GOAL } from '../../engine';
import { addDays, dayHeading } from '../../lib/day';
import { formatServings } from '../../state/actions';
import { useGame } from '../../state/game';
import { pastRecaps, RecapView, weekRangeLabel } from '../recap/Recap';
import { Sheet } from '../../ui/Sheet';
import { DataSection } from './DataSection';
import { db, type Hemisphere, type ThemePref } from '../../db/db';
import { isIOS, useInstall } from '../../pwa/install';
import { IS_ARTIFACT } from '../../lib/target';
import { getCountry } from '../../lib/countries';
import { CountryPicker } from '../../ui/CountryPicker';
import { useSync } from '../../sync/cloud';
import { updateSettings, useLogs, useProfile, useSettings } from '../../state/hooks';
import { AVATARS } from '../onboarding/Onboarding';
import { ChevronIcon } from '../../ui/icons';
import { useAppUpdate } from '../../pwa/UpdatePrompt';

export function Me() {
  const updateReady = useAppUpdate((u) => u.ready);
  const applyUpdate = useAppUpdate((u) => u.apply);
  const profile = useProfile();
  const settings = useSettings();
  const logs = useLogs();
  const { deferred, installed, install } = useInstall();
  const [editing, setEditing] = useState(false);
  const [avoidOpen, setAvoidOpen] = useState(false);
  const [recapsOpen, setRecapsOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const game = useGame();
  if (!profile || !logs || !game) return null;
  const { state, input } = game;
  const avatar = getFruit(profile.avatar);
  const goal = state.goal.today.goal;
  const today = input.today;
  const vacation = (profile.vacations ?? []).find((v) => v.end >= today);

  return (
    <div className="space-y-6 pb-4">
      <header className="flex items-center gap-4 pt-2">
        <div className="size-20 shrink-0 rounded-3xl bg-surface p-2 shadow-card">{avatar && <FruitArt art={avatar.art} />}</div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-3xl font-semibold">{profile.nickname}</h1>
          <p className="text-ink-2">
            {state.level.rank.emoji} Level {state.level.level} {state.level.rank.name} · {state.level.totalXp} XP
          </p>
          <p className="text-sm text-ink-2">
            {state.coverage.overall.discovered} of {state.coverage.overall.total} fruits · {formatServings(state.stats.totalServings)} servings
          </p>
        </div>
      </header>

      <Section title="Your journey">
        <LinkRow to="/progress" label="Your progress" value="Stats & ideas" />
        <LinkRow to="/history" label="History" value={`${state.stats.daysLogged} fruit days`} />
        <Row label="Weekly recaps" value="See past weeks" onClick={() => setRecapsOpen(true)} />
      </Section>

      <Section title="Profile">
        {editing ? (
          <ProfileEditor onDone={() => setEditing(false)} nickname={profile.nickname} avatar={profile.avatar} />
        ) : (
          <Row label="Name and buddy" value={profile.nickname} onClick={() => setEditing(true)} />
        )}
        <Row
          label="Where you’re from"
          value={getCountry(profile.country) ? `${getCountry(profile.country)!.flag} ${getCountry(profile.country)!.name}` : 'Not set'}
          onClick={() => setCountryOpen(true)}
        />
        <Segmented<Hemisphere>
          label="Hemisphere"
          value={profile.hemisphere}
          options={[
            { v: 'north', label: 'Northern' },
            { v: 'south', label: 'Southern' },
          ]}
          onChange={(h) => db.profile.update('me', { hemisphere: h })}
        />
      </Section>

      <Section title="Preferences">
        <div className="px-4 py-3">
          <div className="flex items-baseline justify-between">
            <span className="font-semibold">Daily goal</span>
            <span className="text-sm text-ink-2">{goal} serving{goal === 1 ? '' : 's'} a day</span>
          </div>
          <div className="mt-2 flex gap-1.5" role="radiogroup" aria-label="Daily goal">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={n === goal} aria-label={`${n} a day`} onClick={() => void setDailyGoal(n, today)} className={`grid size-11 place-items-center rounded-full border font-display font-semibold ${n === goal ? 'border-primary bg-primary-soft' : 'border-line bg-bg'}`}>
                {n}
              </button>
            ))}
          </div>
          {!(profile.goals?.length) && <p className="mt-1 text-xs text-ink-2">Using the default of {DEFAULT_DAILY_GOAL}. Changes apply from today, so past days keep their goal.</p>}
        </div>
        <div className="px-4 py-3">
          <div className="flex items-baseline justify-between">
            <span className="font-semibold">Vacation mode</span>
            <span className="text-sm text-ink-2">{vacation ? `Until ${dayHeading(vacation.end)}` : 'Off'}</span>
          </div>
          <p className="mt-1 text-sm text-ink-2">Pauses your streak while you’re away. Nothing else changes.</p>
          {vacation ? (
            <button type="button" onClick={() => void setVacation(null, today)} className="mt-2 min-h-11 rounded-full border border-line px-4 text-sm font-semibold">
              End vacation
            </button>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[3, 7, 14, 30].map((d) => (
                <button key={d} type="button" onClick={() => void setVacation({ start: today, end: addDays(today, d - 1) }, today)} className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold">
                  {d} days
                </button>
              ))}
            </div>
          )}
        </div>
        <Row
          label="Fruits I avoid"
          value={profile.avoid?.length ? `${profile.avoid.length} hidden` : 'None'}
          onClick={() => setAvoidOpen(true)}
        />
      </Section>

      <Section title="Look and feel">
        <Segmented<ThemePref>
          label="Theme"
          value={settings.theme}
          options={[
            { v: 'light', label: 'Light' },
            { v: 'dark', label: 'Dark' },
            { v: 'system', label: 'Auto' },
          ]}
          onChange={(theme) => updateSettings({ theme })}
        />
        <Segmented<'system' | 'on' | 'off'>
          label="Reduce motion"
          value={settings.reducedMotion}
          options={[
            { v: 'system', label: 'Auto' },
            { v: 'on', label: 'On' },
            { v: 'off', label: 'Off' },
          ]}
          onChange={(reducedMotion) => updateSettings({ reducedMotion })}
        />
        <Toggle label="Vibration feedback" checked={settings.haptics} onChange={(haptics) => updateSettings({ haptics })} />
        <Toggle label="Sound effects" checked={Boolean(settings.sound)} onChange={(sound) => updateSettings({ sound })} />
      </Section>

      <Section title="App">
        {IS_ARTIFACT ? (
          <p className="px-4 py-3 text-sm text-ink-2">You’re using the web preview of Fruits Atlas. Your Atlas is saved in this browser.</p>
        ) : installed ? (
          <Row label="Installed on this device" value="Yes" />
        ) : deferred ? (
          <Row label="Install Fruits Atlas" value="Install" onClick={() => void install()} />
        ) : (
          <p className="px-4 py-3 text-sm text-ink-2">
            {isIOS()
              ? 'To install: tap the Share button in Safari, then “Add to Home Screen”.'
              : 'To install: open your browser menu and choose “Install app” or “Add to Home screen”.'}
          </p>
        )}
        {updateReady && <Row label="New version ready" value="Update now" onClick={applyUpdate} />}
        <Row label="Version" value={__APP_VERSION__} />
      </Section>

      <Section title="Your data">
        {IS_ARTIFACT ? (
          <SyncStatusLine />
        ) : (
          <p className="px-4 py-3 text-sm text-ink-2">
            {settings.persisted
              ? 'Your Atlas is stored privately on this device, and the browser has agreed to keep it. Export a backup now and then to move it to a new phone.'
              : 'Your Atlas is stored privately on this device. Installing the app and exporting a backup now and then keeps it safe.'}
          </p>
        )}
        <DataSection />
      </Section>

      <Sheet open={countryOpen} onClose={() => setCountryOpen(false)} label="Where you’re from">
        <div className="px-4 pt-3 pb-4">
          <h2 className="mb-3 font-display text-xl font-semibold">Where are you from?</h2>
          <CountryPicker
            country={profile.country ?? null}
            hemisphere={profile.hemisphere}
            onCountry={(c) => void db.profile.update('me', c.code ? { country: c.code, hemisphere: c.hemisphere } : { country: undefined })}
            onHemisphere={(h) => void db.profile.update('me', { hemisphere: h })}
            listClassName="max-h-[50dvh]"
          />
        </div>
      </Sheet>

      <Sheet open={recapsOpen} onClose={() => setRecapsOpen(false)} label="Weekly recaps">
        <div className="max-h-[80dvh] overflow-y-auto px-4 pt-3 pb-4">
          <h2 className="font-display text-xl font-semibold">Weekly recaps</h2>
          {pastRecaps(state, input).length === 0 ? (
            <p className="mt-2 text-ink-2">Your first recap arrives after your first full week.</p>
          ) : (
            pastRecaps(state, input).map((r) => (
              <section key={r.weekKey} className="mt-4 rounded-3xl border border-line p-4">
                <h3 className="mb-2 font-display font-semibold">{weekRangeLabel(r)}</h3>
                <RecapView recap={r} />
              </section>
            ))
          )}
        </div>
      </Sheet>

      <Sheet open={avoidOpen} onClose={() => setAvoidOpen(false)} label="Fruits I avoid">
        <AvoidEditor avoid={profile.avoid ?? []} />
      </Sheet>
    </div>
  );
}

function AvoidEditor({ avoid }: { avoid: string[] }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => (q.trim() ? searchFruits(q, 30) : [...avoid.map((id) => getFruit(id)!).filter(Boolean), ...CATALOG.filter((f) => !avoid.includes(f.id)).slice(0, 24)]), [q, avoid]);
  return (
    <div className="flex max-h-[80dvh] flex-col px-4 pt-3">
      <h2 className="font-display text-xl font-semibold">Fruits I avoid</h2>
      <p className="mt-1 text-sm text-ink-2">Allergies or dislikes. We won’t suggest these, and they don’t count against your completion. Logging one still counts.</p>
      <input
        data-autofocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search fruits"
        aria-label="Search fruits to avoid"
        className="mt-3 min-h-12 rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary focus-visible:outline-none"
      />
      <ul className="mt-3 flex-1 overflow-y-auto pb-4">
        {list.map((f) => {
          const on = avoid.includes(f.id);
          return (
            <li key={f.id}>
              <label className="flex min-h-14 items-center gap-3 border-b border-line">
                <div className="size-10 shrink-0">
                  <FruitArt art={f.art} />
                </div>
                <span className="flex-1 font-semibold">{f.name}</span>
                <input type="checkbox" checked={on} onChange={(e) => void setAvoid(f.id, e.target.checked)} className="size-6 accent-[var(--primary)]" aria-label={`Avoid ${f.name}`} />
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ProfileEditor({ nickname, avatar, onDone }: { nickname: string; avatar: string; onDone: () => void }) {
  const [name, setName] = useState(nickname);
  const [pick, setPick] = useState(avatar);
  return (
    <div className="space-y-3 p-4">
      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 24))}
        aria-label="Nickname"
        className="min-h-12 w-full rounded-2xl border border-line bg-bg px-4 outline-none focus:border-primary"
      />
      <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Avatar">
        {AVATARS.map((id) => {
          const f = getFruit(id);
          if (!f) return null;
          return (
            <button key={id} type="button" role="radio" aria-checked={id === pick} aria-label={f.name} onClick={() => setPick(id)} className={`aspect-square rounded-xl border-2 p-1 ${id === pick ? 'border-primary bg-primary-soft' : 'border-transparent'}`}>
              <FruitArt art={f.art} />
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={async () => {
          await db.profile.update('me', { nickname: name.trim() || 'Fruit Friend', avatar: pick });
          onDone();
        }}
        className="min-h-12 w-full rounded-2xl bg-primary font-display font-semibold text-primary-ink"
      >
        Save
      </button>
    </div>
  );
}

function ago(iso: string | undefined): string {
  if (!iso) return '';
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return h < 24 ? `${h} h ago` : new Date(iso).toLocaleDateString();
}

function SyncStatusLine() {
  const { status, lastSyncedAt, message } = useSync();
  const on = status === 'synced' || status === 'syncing';
  return (
    <div className="px-4 py-3 text-sm" role="status">
      <p className="font-semibold">
        <span aria-hidden>{on ? '☁️ ' : status === 'connecting' ? '⏳ ' : '📱 '}</span>
        {status === 'synced' && `Synced to your claude.ai account · ${ago(lastSyncedAt)}`}
        {status === 'syncing' && 'Syncing…'}
        {status === 'connecting' && 'Connecting to your synced copy…'}
        {(status === 'off' || status === 'waiting' || status === 'error') && 'Saved on this device'}
      </p>
      <p className="mt-0.5 text-ink-2">
        {on ? 'Open Fruits Atlas on another device while signed in and you’ll see the same Atlas. Only you can see it.' : (message ?? 'Export a backup now and then to keep it safe.')}
      </p>
    </div>
  );
}

function LinkRow({ to, label, value }: { to: string; label: string; value: string }) {
  return (
    <Link to={to} className="flex min-h-14 w-full items-center justify-between px-4">
      <span className="font-semibold">{label}</span>
      <span className="inline-flex items-center gap-1 text-ink-2">
        {value}
        <ChevronIcon className="size-4" />
      </span>
    </Link>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-ink-2">{title}</h2>
      <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card [&>*+*]:border-t [&>*+*]:border-line">{children}</div>
    </section>
  );
}

function Row({ label, value, onClick }: { label: string; value: string; onClick?: () => void }) {
  // Rows that open something get the same chevron as the rows that navigate.
  const inner = (
    <>
      <span className="font-semibold">{label}</span>
      <span className="inline-flex items-center gap-1 text-ink-2">
        {value}
        {onClick && <ChevronIcon className="size-4" />}
      </span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center justify-between px-4 text-left">
      {inner}
    </button>
  ) : (
    <div className="flex min-h-14 items-center justify-between px-4">{inner}</div>
  );
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
      <span className="font-semibold">{label}</span>
      <div className="flex rounded-xl bg-surface-2 p-1" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.v}
            type="button"
            role="radio"
            aria-checked={o.v === value}
            onClick={() => onChange(o.v)}
            className={`min-h-11 rounded-lg px-3 text-sm font-bold ${o.v === value ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-14 items-center justify-between px-4">
      <span className="font-semibold">{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className="relative h-7 w-12 rounded-full bg-surface-2 transition-colors peer-checked:bg-leaf peer-focus-visible:outline-3 peer-focus-visible:outline-primary after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-surface after:shadow after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}
