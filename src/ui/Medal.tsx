import { FruitArt } from '../art/FruitArt';
import { getFruit } from '../catalog';
import { FlameIcon } from './icons';

/**
 * What each badge shows, drawn with the app's own fruit art: a colour badge holds a fruit of
 * that colour, a region badge that region's signature fruit, Goal Getter a full plate.
 * 'flame' draws the streak flame instead of fruit.
 */
const ART: Record<string, string[]> = {
  'first-bite': ['apple'],
  explorer: ['banana', 'apple', 'orange'],
  centurion: ['mango', 'grape', 'strawberry'],
  'taste-the-rainbow': ['strawberry', 'banana', 'grape'],
  'rainbow-day': ['orange', 'blueberry', 'lemon'],
  'rainbow-week': ['raspberry', 'pear', 'plum'],
  'color-red': ['strawberry'],
  'color-orange': ['orange'],
  'color-yellow': ['banana'],
  'color-green': ['pear'],
  'color-purple': ['grape'],
  'color-white': ['asian-pear'],
  'color-brown': ['kiwi'],
  passport: ['pineapple', 'mango', 'cherry'],
  'world-tour': ['pineapple', 'watermelon', 'lychee'],
  'region-americas': ['pineapple'],
  'region-europe-med': ['cherry'],
  'region-africa': ['watermelon'],
  'region-mideast-central-asia': ['pomegranate'],
  'region-south-asia': ['mango'],
  'region-east-se-asia': ['lychee'],
  'region-oceania': ['finger-lime'],
  'in-season': ['peach'],
  'four-seasons': ['cherry', 'pear', 'orange'],
  'rare-find': ['soursop'],
  'exotic-hunter': ['mangosteen'],
  legend: ['jabuticaba'],
  collector: ['dragon-fruit', 'rambutan', 'persimmon'],
  streak: ['flame'],
  'goal-getter': ['apple', 'pear', 'banana'],
  'weekend-warrior': ['watermelon', 'cherry'],
  'surprise-fruit': ['tomato'],
  'brave-nose': ['durian'],
  'midnight-snack': ['banana'],
  'berry-bonanza': ['strawberry', 'blueberry', 'raspberry'],
};

const TRACK_ART: Record<string, string[]> = {
  explorer: ['apple'],
  rainbow: ['strawberry', 'banana', 'grape'],
  globetrotter: ['pineapple', 'mango', 'cherry'],
  seasonal: ['peach'],
  collector: ['dragon-fruit'],
  consistency: ['flame'],
  secret: ['durian'],
};

/** Medal materials. Secret badges are plum ink with a gold rim: a mystery rather than a colour. */
const TIER = {
  bronze: ['var(--tier-bronze)', 'var(--tier-bronze-deep)'],
  silver: ['var(--tier-silver)', 'var(--tier-silver-deep)'],
  gold: ['var(--tier-gold)', 'var(--tier-gold-deep)'],
  secret: ['var(--tier-secret)', 'var(--tier-gold-deep)'],
} as const;

/** Where 1, 2 or 3 fruits sit on the medal's plate: [centre x %, centre y %, size %]. */
const SPOTS: Record<number, [number, number, number][]> = {
  1: [[50, 52, 58]],
  2: [
    [37, 54, 44],
    [63, 50, 44],
  ],
  3: [
    [50, 38, 38],
    [33, 60, 38],
    [67, 60, 38],
  ],
};

/** Round medal drawn from fruit art. `tier` null/undefined = locked: a silhouette on a dashed disc. */
export function Medal({ id, tier, track, size = 64 }: { id: string; tier?: string | null; track?: string; size?: number }) {
  const locked = !tier;
  const [face, rim] = TIER[(tier ?? 'bronze') as keyof typeof TIER] ?? TIER.bronze;
  const art = ART[id] ?? TRACK_ART[track ?? ''] ?? ['apple'];
  const flame = art[0] === 'flame';
  const fruits = flame ? [] : art.map((a) => getFruit(a)).filter((f) => f !== undefined).slice(0, 3);
  const spots = SPOTS[fruits.length] ?? SPOTS[1]!;
  return (
    <div
      aria-hidden
      className="relative shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: locked ? 'var(--surface-2)' : `radial-gradient(circle at 35% 30%, ${face}, ${rim})`,
        border: `${Math.max(2, size / 18)}px ${locked ? 'dashed' : 'solid'} ${locked ? 'var(--silhouette-2)' : rim}`,
      }}
    >
      {/* The plate the fruit sits on. */}
      <div
        className="absolute rounded-full"
        style={{
          inset: size * 0.1,
          background: locked ? 'transparent' : 'var(--surface)',
          boxShadow: locked ? undefined : `inset 0 ${size / 40}px ${size / 16}px rgb(60 40 20 / 0.18)`,
        }}
      />
      {flame ? (
        <span className="absolute inset-0 grid place-items-center" style={{ color: locked ? 'var(--silhouette-2)' : 'var(--primary)' }}>
          <FlameIcon className="size-[52%]" />
        </span>
      ) : (
        fruits.map((f, i) => {
          const [x, y, s] = spots[i]!;
          return (
            <div key={f.id} className="absolute" style={{ left: `${x - s / 2}%`, top: `${y - s / 2}%`, width: `${s}%`, height: `${s}%` }}>
              <FruitArt art={f.art} silhouette={locked} />
            </div>
          );
        })
      )}
    </div>
  );
}
