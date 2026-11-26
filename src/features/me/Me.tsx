import { useState } from 'react';
import { FruitArt } from '../../art/FruitArt';
import { CATALOG_SIZE, getFruit } from '../../catalog';
import { db, type Hemisphere, type ThemePref } from '../../db/db';
import { isIOS, useInstall } from '../../pwa/install';
import { discoveredIds } from '../../state/derive';
import { updateSettings, useLogs, useProfile, useSettings } from '../../state/hooks';
import { AVATARS } from '../onboarding/Onboarding';

export function Me() {
  const profile = useProfile();
  const settings = useSettings();
  const logs = useLogs();
  const { deferred, installed, install } = useInstall();
  const [editing, setEditing] = useState(false);
  if (!profile || !logs) return null;
  const avatar = getFruit(profile.avatar);
  const servings = logs.reduce((n, l) => n + (l.source === 'log' ? l.servings : 0), 0);

  return (
    <div className="space-y-6 pb-4">
      <header className="flex items-center gap-4 pt-2">
        <div className="size-20 shrink-0 rounded-3xl bg-surface p-2 shadow-card">{avatar && <FruitArt art={avatar.art} />}</div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-3xl font-semibold">{profile.nickname}</h1>
          <p className="text-ink-2">
            {discoveredIds(logs).size} of {CATALOG_SIZE} fruits · {servings} servings logged
          </p>
        </div>
      </header>

      <Section title="Profile">
        {editing ? (
          <ProfileEditor onDone={() => setEditing(false)} nickname={profile.nickname} avatar={profile.avatar} />
        ) : (
          <Row label="Name and buddy" value={profile.nickname} onClick={() => setEditing(true)} />
        )}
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

      <Section title="Look and feel">
        <Segmented<ThemePref>
          label="Theme"
          value={settings.theme}
          options={[
            { v: 'system', label: 'Auto' },
            { v: 'light', label: 'Light' },
            { v: 'dark', label: 'Dark' },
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
      </Section>

      <Section title="App">
        {installed ? (
          <Row label="Installed on this device" value="✓" />
        ) : deferred ? (
          <Row label="Install Fruits Atlas" value="Install" onClick={() => void install()} />
        ) : (
          <p className="px-4 py-3 text-sm text-ink-2">
            {isIOS()
              ? 'To install: tap the Share button in Safari, then “Add to Home Screen”.'
              : 'To install: open your browser menu and choose “Install app” or “Add to Home screen”.'}
          </p>
        )}
        <p className="border-t border-line px-4 py-3 text-sm text-ink-2">
          {settings.persisted
            ? 'Your Atlas is stored privately on this device, and the browser has agreed to keep it.'
            : 'Your Atlas is stored privately on this device. Installing the app helps keep it safe. Backups arrive in a later update.'}
        </p>
      </Section>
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

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-1.5 px-1 text-xs font-bold uppercase tracking-wide text-ink-2">{title}</h2>
      <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card [&>*+*]:border-t [&>*+*]:border-line">{children}</div>
    </section>
  );
}

function Row({ label, value, onClick }: { label: string; value: string; onClick?: () => void }) {
  const inner = (
    <>
      <span className="font-semibold">{label}</span>
      <span className="text-ink-2">{value}</span>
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
            className={`min-h-9 rounded-lg px-3 text-sm font-bold ${o.v === value ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}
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
