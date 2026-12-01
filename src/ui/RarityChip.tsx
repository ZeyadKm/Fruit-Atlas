import { RARITY_LABELS, type Rarity } from '../catalog/types';

/** A small drawn shape per rarity, so rarity never relies on colour alone. */
export function RarityShape({ rarity, className = 'size-2.5' }: { rarity: Rarity; className?: string }) {
  const path: Record<Rarity, string> = {
    common: 'M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16z',
    uncommon: 'M12 2.5l9.5 9.5L12 21.5 2.5 12z',
    rare: 'M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z',
    exotic: 'M12 2c.9 5.2 4.8 9.1 10 10-5.2.9-9.1 4.8-10 10-.9-5.2-4.8-9.1-10-10 5.2-.9 9.1-4.8 10-10z',
    legendary: 'M3 18.5h18l-1.6-11-4.4 4.2L12 5l-3 6.7-4.4-4.2z',
  };
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d={path[rarity]} />
    </svg>
  );
}

export function RarityChip({ rarity, size = 'sm' }: { rarity: Rarity; size?: 'xs' | 'sm' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-display font-semibold ${
        size === 'xs' ? 'px-1.5 text-[11px] leading-5' : 'px-2 text-xs leading-6'
      }`}
      style={{ color: `var(--rar-${rarity})`, borderColor: `color-mix(in srgb, var(--rar-${rarity}) 40%, transparent)` }}
    >
      <RarityShape rarity={rarity} />
      {RARITY_LABELS[rarity]}
    </span>
  );
}
