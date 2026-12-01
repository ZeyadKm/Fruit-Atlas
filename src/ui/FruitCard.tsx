import { FruitArt } from '../art/FruitArt';
import { COLOR_LABELS, REGION_SHORT } from '../catalog/types';
import { fruitNumber, type FruitData } from '../catalog';

interface Props {
  fruit: FruitData;
  discovered: boolean;
  /** Show the name even if undiscovered (the user searched for it). */
  named?: boolean;
  avoided?: boolean;
  onClick?: () => void;
}

/** Collectible card: full art when discovered, a silhouette with hints when not. */
export function FruitCard({ fruit, discovered, named = false, avoided = false, onClick }: Props) {
  const showName = discovered || named;
  const rare = discovered && !fruit.custom && fruit.rarity !== 'common';
  const frame = rare ? `var(--rar-${fruit.rarity})` : 'var(--line)';
  const number = fruitNumber(fruit.id);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex w-full flex-col items-center rounded-2xl border-2 p-2 pb-2.5 text-center transition-transform active:scale-[0.97] ${
        discovered ? 'bg-surface shadow-card' : 'border-dashed bg-surface-2/55'
      }`}
      style={{ borderColor: discovered ? frame : 'var(--silhouette-2)', ...(rare ? { backgroundColor: `color-mix(in srgb, var(--rar-${fruit.rarity}) 7%, var(--surface))` } : {}) }}
    >
      {discovered && fruit.rarity === 'legendary' && !fruit.custom && (
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[14px] bg-[linear-gradient(135deg,transparent_30%,rgb(255_220_120/0.35)_50%,transparent_70%)]" />
      )}
      {number && (
        <span aria-hidden className="absolute top-1.5 left-2 text-[11px] font-bold tracking-wide text-ink-2 tabular-nums">
          {number}
        </span>
      )}
      <div className={`aspect-square w-full ${discovered ? '' : 'shimmer'} ${avoided ? 'opacity-45 grayscale' : ''}`}>
        <FruitArt art={fruit.art} silhouette={!discovered} />
      </div>
      {/* Accessible name = visible text plus screen-reader-only context, in reading order. */}
      {showName ? (
        <p className="mt-1 w-full truncate font-display text-[13px] leading-tight font-semibold">
          {fruit.name}
          <span className="sr-only">({discovered ? `${fruit.custom ? 'custom fruit' : fruit.rarity}, discovered` : 'not discovered yet'})</span>
        </p>
      ) : (
        // Undiscovered: the hint is the title, so every silhouette says something.
        <p className="mt-1 w-full truncate font-display text-[13px] leading-tight font-semibold text-ink-2">
          <span className="sr-only">Undiscovered fruit, </span>
          {COLOR_LABELS[fruit.colorFamily]} · {REGION_SHORT[fruit.region]}
        </p>
      )}
      {avoided ? (
        <p className="w-full truncate text-xs leading-tight text-ink-2">Hidden by you</p>
      ) : (
        fruit.custom && <p className="w-full truncate text-xs leading-tight text-ink-2">Your own fruit</p>
      )}
    </button>
  );
}
