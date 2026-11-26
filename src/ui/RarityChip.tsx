import { RARITY_GLYPHS, RARITY_LABELS, type Rarity } from '../catalog/types';

export function RarityChip({ rarity, size = 'sm' }: { rarity: Rarity; size?: 'xs' | 'sm' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-display font-semibold ${
        size === 'xs' ? 'px-1.5 text-[11px] leading-5' : 'px-2 text-xs leading-6'
      }`}
      style={{ color: `var(--rar-${rarity})`, borderColor: `color-mix(in srgb, var(--rar-${rarity}) 40%, transparent)` }}
    >
      <span aria-hidden>{RARITY_GLYPHS[rarity]}</span>
      {RARITY_LABELS[rarity]}
    </span>
  );
}
