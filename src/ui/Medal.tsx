const TRACK_EMOJI: Record<string, string> = {
  explorer: '🧭',
  rainbow: '🌈',
  globetrotter: '🌍',
  seasonal: '🍂',
  collector: '💎',
  consistency: '🔥',
  secret: '🤫',
};

const TIER_COLORS: Record<string, [string, string]> = {
  bronze: ['#c98a4b', '#8a5428'],
  silver: ['#c9ced6', '#7d8794'],
  gold: ['#f4c745', '#b98a0c'],
  secret: ['#b48cf2', '#6a3fb0'],
  locked: ['var(--surface-2)', 'var(--line)'],
};

/** Emoji for an achievement id (by its track prefix) — callers can pass `track` directly. */
export function emojiFor(idOrTrack: string, track?: string): string {
  if (track && TRACK_EMOJI[track]) return TRACK_EMOJI[track]!;
  if (TRACK_EMOJI[idOrTrack]) return TRACK_EMOJI[idOrTrack]!;
  if (idOrTrack.startsWith('color-') || idOrTrack.includes('rainbow')) return TRACK_EMOJI.rainbow!;
  if (idOrTrack.startsWith('region-') || idOrTrack === 'passport' || idOrTrack === 'world-tour') return TRACK_EMOJI.globetrotter!;
  if (idOrTrack.includes('season')) return TRACK_EMOJI.seasonal!;
  if (['rare-find', 'exotic-hunter', 'legend', 'collector'].includes(idOrTrack)) return TRACK_EMOJI.collector!;
  if (['streak', 'goal-getter', 'weekend-warrior'].includes(idOrTrack)) return TRACK_EMOJI.consistency!;
  if (['surprise-fruit', 'brave-nose', 'midnight-snack', 'berry-bonanza'].includes(idOrTrack)) return TRACK_EMOJI.secret!;
  return TRACK_EMOJI.explorer!;
}

/** Round medal: tier-coloured ring with the track emoji. `tier` null/undefined = locked outline. */
export function Medal({ id, tier, track, size = 64 }: { id: string; tier?: string | null; track?: string; size?: number }) {
  const [light, dark] = TIER_COLORS[tier ?? 'locked'] ?? TIER_COLORS.locked!;
  const locked = !tier;
  return (
    <div
      aria-hidden
      className="relative grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: locked ? 'var(--surface-2)' : `radial-gradient(circle at 35% 30%, ${light}, ${dark})`,
        border: `${Math.max(2, size / 18)}px ${locked ? 'dashed' : 'solid'} ${locked ? 'var(--line)' : dark}`,
        boxShadow: locked ? undefined : `inset 0 0 0 ${size / 14}px rgb(255 255 255 / 0.25)`,
      }}
    >
      <span style={{ fontSize: size * 0.42, filter: locked ? 'grayscale(1) opacity(0.45)' : undefined }}>{emojiFor(id, track)}</span>
    </div>
  );
}
