import { FruitArt } from '../art/FruitArt';
import { COLOR_LABELS, REGION_LABELS } from '../catalog/types';
import type { FruitData } from '../catalog';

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
  const frame = discovered && !fruit.custom && fruit.rarity !== 'common' ? `var(--rar-${fruit.rarity})` : 'var(--line)';
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex w-full flex-col items-center rounded-2xl border-2 bg-surface p-2 pb-2.5 text-center shadow-card transition-transform active:scale-[0.97]"
      style={{ borderColor: frame }}
    >
      {discovered && fruit.rarity === 'legendary' && !fruit.custom && (
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[14px] bg-[linear-gradient(135deg,transparent_30%,rgb(255_220_120/0.35)_50%,transparent_70%)]" />
      )}
      <div className={`aspect-square w-full ${discovered ? '' : 'shimmer'}`}>
        <FruitArt art={fruit.art} silhouette={!discovered} />
      </div>
      {/* Accessible name = visible text plus screen-reader-only context, in reading order. */}
      <p className="mt-1 w-full truncate font-display text-[13px] font-semibold leading-tight">
        {!showName && <span className="sr-only">Undiscovered fruit</span>}
        <span aria-hidden={!showName}>{showName ? fruit.name : '???'}</span>
        {showName && <span className="sr-only">({discovered ? `${fruit.custom ? 'custom fruit' : fruit.rarity}, discovered` : 'not discovered yet'})</span>}
      </p>
      {avoided ? (
        <p className="w-full truncate text-[11px] leading-tight text-ink-2">Hidden by you</p>
      ) : fruit.custom ? (
        <p className="w-full truncate text-[11px] leading-tight text-ink-2">Custom</p>
      ) : (
        !discovered && (
          <p className="w-full truncate text-[11px] leading-tight text-ink-2">
            {COLOR_LABELS[fruit.colorFamily]} · {REGION_LABELS[fruit.region].split(' ')[0]}
          </p>
        )
      )}
    </button>
  );
}
