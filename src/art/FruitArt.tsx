import { useId, type ReactNode } from 'react';
import type { FruitArtSpec, Shape } from '../catalog/types';
import { shade } from './color';

interface Props {
  art: FruitArtSpec;
  /** Draw as a flat silhouette (undiscovered fruit). */
  silhouette?: boolean;
  size?: number | string;
  className?: string;
  title?: string;
}

const LEAF = '#4d9a52';
const LEAF_DARK = '#3a7a3f';
const STEM = '#7a5236';

/** Where each shape's top sits, so the leaf/stem lands on the fruit. */
const TOP: Record<Shape, [number, number]> = {
  round: [50, 25],
  oval: [56, 21],
  pear: [52, 16],
  banana: [80, 20],
  berry: [50, 32],
  strawberry: [50, 30],
  cluster: [50, 16],
  bramble: [50, 28],
  citrus: [50, 23],
  melon: [50, 24],
  pineapple: [50, 34],
  star: [50, 18],
  spiky: [50, 22],
  long: [70, 16],
  pod: [22, 46],
  dragon: [50, 22],
  tomato: [50, 30],
  pepper: [50, 30],
  pomegranate: [50, 20],
  cherry: [58, 18],
  pumpkin: [50, 30],
  persimmon: [50, 32],
  stone: [52, 25],
  date: [50, 22],
  kiwi: [50, 22],
  mangosteen: [50, 30],
};

/** Shapes that draw their own top (calyx, stem, crown), so the generic leaf is skipped. */
const OWN_TOP = new Set<Shape>(['pineapple', 'tomato', 'pepper', 'pomegranate', 'cherry', 'pumpkin', 'persimmon', 'date', 'kiwi', 'mangosteen']);

/**
 * Original procedural fruit illustration. One soft, flat style for every fruit:
 * body + darker underside + highlight + per-shape detail, optional leaf.
 * Silhouette mode keeps only the outline shape in a single flat colour.
 */
export function FruitArt({ art, silhouette = false, size = '100%', className, title }: Props) {
  const uid = useId().replace(/:/g, '');
  const clip = `clip-${uid}`;
  const sil = silhouette;
  // Silhouettes carry a faint wash of the fruit's colour: a hint, not a reveal.
  const silBody = `color-mix(in srgb, ${art.body} 24%, var(--silhouette))`;
  const silEdge = `color-mix(in srgb, ${art.body} 30%, var(--silhouette-2))`;
  const body = sil ? silBody : art.body;
  const dark = sil ? silBody : shade(art.body, 0.22);
  const accent = sil ? silEdge : art.accent;
  const outline = sil ? silEdge : shade(art.body, 0.38);

  const { path, detail, top } = shapeParts(art.shape, { body, dark, accent, outline, sil });
  const [tx, ty] = TOP[art.shape];

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <clipPath id={clip}>{path}</clipPath>
      </defs>
      {/* ground shadow */}
      <ellipse cx="50" cy="91" rx="26" ry="4" fill={sil ? 'var(--silhouette-2)' : 'rgb(60 40 20 / 0.14)'} />
      <g fill={body} stroke={outline} strokeWidth="1.6" strokeLinejoin="round">
        {path}
      </g>
      {!sil && (
        <g clipPath={`url(#${clip})`}>
          {/* underside shade */}
          <ellipse cx="50" cy="98" rx="60" ry="30" fill={dark} opacity="0.55" />
          {detail}
          {/* highlight */}
          <ellipse cx="36" cy="38" rx="11" ry="7" fill="#fff" opacity="0.32" transform="rotate(-30 36 38)" />
        </g>
      )}
      {top}
      {art.leaf && !OWN_TOP.has(art.shape) && <Leaf x={tx} y={ty} sil={sil} />}
    </svg>
  );
}

function Leaf({ x, y, sil }: { x: number; y: number; sil: boolean }) {
  const leaf = sil ? 'var(--silhouette-2)' : LEAF;
  const vein = sil ? 'var(--silhouette)' : LEAF_DARK;
  const stem = sil ? 'var(--silhouette-2)' : STEM;
  return (
    <g>
      <path d={`M${x} ${y + 3} q-1 -7 2 -11`} stroke={stem} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d={`M${x + 1} ${y - 5} c6 -9 16 -9 20 -4 c-5 6 -14 8 -20 4z`} fill={leaf} />
      {!sil && <path d={`M${x + 2} ${y - 5} q8 -4 17 -4`} stroke={vein} strokeWidth="1" fill="none" />}
    </g>
  );
}

interface Paint {
  body: string;
  dark: string;
  accent: string;
  outline: string;
  sil: boolean;
}

function shapeParts(shape: Shape, p: Paint): { path: ReactNode; detail: ReactNode; top?: ReactNode } {
  const green = p.sil ? 'var(--silhouette-2)' : LEAF;
  const greenDark = p.sil ? 'var(--silhouette-2)' : LEAF_DARK;
  const stem = p.sil ? 'var(--silhouette-2)' : STEM;
  switch (shape) {
    case 'round':
      return {
        path: <path d="M50 26 C68 22 84 36 82 58 C80 78 66 88 50 88 C34 88 20 78 18 58 C16 36 32 22 50 26Z" />,
        detail: <path d="M44 27 q6 4 12 0" stroke={p.dark} strokeWidth="1.5" fill="none" opacity="0.6" />,
      };
    case 'oval':
      return {
        path: <ellipse cx="50" cy="56" rx="26" ry="34" transform="rotate(-18 50 56)" />,
        detail: (
          <g fill={p.accent} opacity="0.35">
            {dots([[42, 50], [56, 44], [48, 64], [60, 60], [40, 70], [54, 76], [64, 52]], 1.4)}
          </g>
        ),
      };
    case 'pear':
      return {
        path: <path d="M52 16 C60 16 62 28 64 38 C66 48 82 56 80 72 C78 86 64 90 50 90 C36 90 22 86 20 72 C18 56 36 48 40 38 C42 28 44 16 52 16Z" />,
        detail: <g fill={p.accent} opacity="0.4">{dots([[44, 60], [58, 66], [50, 76], [64, 78], [36, 74]], 1.2)}</g>,
      };
    case 'banana':
      return {
        path: <path d="M82 20 C86 24 86 30 84 36 C78 62 58 84 30 86 C22 86 16 84 16 80 C16 76 22 76 28 74 C52 68 70 50 76 26 C77 21 79 18 82 20Z" />,
        detail: (
          <g>
            <path d="M80 26 C74 54 56 74 26 80" stroke={p.accent} strokeWidth="2" fill="none" opacity="0.5" />
            <rect x="80" y="16" width="6" height="7" rx="2" fill={STEM} transform="rotate(20 83 19)" />
            <circle cx="18" cy="81" r="2.2" fill={STEM} opacity="0.8" />
          </g>
        ),
      };
    case 'berry':
      return {
        path: <circle cx="50" cy="60" r="26" />,
        detail: (
          <g>
            <path d="M42 38 l4 4 l4 -6 l4 6 l4 -4 l-2 8 h-12z" fill={p.dark} opacity="0.8" />
            <circle cx="50" cy="42" r="3" fill={p.accent} opacity="0.7" />
          </g>
        ),
      };
    case 'strawberry':
      return {
        path: <path d="M50 88 C36 80 18 62 20 44 C22 32 34 28 50 32 C66 28 78 32 80 44 C82 62 64 80 50 88Z" />,
        detail: (
          <g>
            <g fill={p.accent}>
              {dots([[34, 44], [46, 42], [58, 44], [68, 46], [30, 56], [42, 54], [54, 54], [66, 56], [38, 66], [50, 66], [62, 66], [46, 76], [56, 76]], 1.5)}
            </g>
            {!p.sil && <path d="M34 34 l8 -2 l8 -6 l8 6 l8 2 l-8 4 l-8 -2 l-8 2z" fill={LEAF} />}
          </g>
        ),
      };
    case 'cluster':
      return {
        path: (
          <g>
            {dots([[38, 30], [50, 28], [62, 30], [32, 44], [44, 42], [56, 42], [68, 44], [38, 56], [50, 56], [62, 56], [44, 69], [56, 69], [50, 81]], 9)}
          </g>
        ),
        detail: (
          <g fill="#fff" opacity="0.28">
            {dots([[35, 27], [47, 25], [41, 39], [53, 39], [35, 53], [47, 53], [41, 66]], 2.4)}
          </g>
        ),
      };
    case 'bramble':
      return {
        path: <path d="M50 28 C68 28 80 40 78 58 C76 76 62 88 50 88 C38 88 24 76 22 58 C20 40 32 28 50 28Z" />,
        detail: (
          <g fill="none" stroke={p.dark} strokeWidth="1.3" opacity="0.8">
            {dots([[36, 42], [50, 38], [64, 42], [30, 56], [44, 52], [58, 52], [70, 56], [36, 68], [50, 66], [64, 68], [44, 80], [56, 80]], 6.5)}
          </g>
        ),
      };
    case 'citrus':
      return {
        path: <circle cx="50" cy="56" r="33" />,
        detail: (
          <g>
            <g fill={p.dark} opacity="0.35">
              {dots([[30, 50], [40, 40], [56, 36], [68, 46], [72, 62], [62, 76], [46, 80], [32, 70], [50, 58], [40, 62], [60, 58], [52, 48]], 1.1)}
            </g>
            <circle cx="50" cy="26" r="2.5" fill={p.dark} />
          </g>
        ),
      };
    case 'melon':
      return {
        path: <ellipse cx="50" cy="58" rx="40" ry="31" />,
        detail: (
          <g stroke={p.sil ? p.accent : shade(p.body, 0.35)} strokeWidth="4" fill="none" opacity="0.75">
            <path d="M50 27 C42 40 42 76 50 89" />
            <path d="M32 31 C22 44 22 72 32 86" />
            <path d="M68 31 C78 44 78 72 68 86" />
            <path d="M16 46 C12 54 12 62 16 70" />
            <path d="M84 46 C88 54 88 62 84 70" />
          </g>
        ),
      };
    case 'pineapple':
      return {
        path: (
          <g>
            <path d="M50 4 l4 14 l8 -10 l-2 16 l10 -6 l-8 14 H38 l-8 -14 l10 6 l-2 -16 l8 10z" fill={p.sil ? undefined : LEAF} stroke={p.sil ? undefined : LEAF_DARK} />
            <ellipse cx="50" cy="62" rx="27" ry="30" />
          </g>
        ),
        detail: (
          <g stroke={p.dark} strokeWidth="1.4" fill="none" opacity="0.7">
            <path d="M24 46 L58 92 M30 36 L76 86 M42 32 L80 70 M22 62 L46 92 M76 46 L42 92 M70 36 L24 86 M58 32 L20 70 M78 62 L54 92" />
          </g>
        ),
      };
    case 'star':
      return {
        path: <path d="M50 18 C54 18 58 36 62 42 C68 46 86 46 86 52 C86 58 70 64 68 70 C68 78 74 92 68 94 C62 96 54 82 50 82 C46 82 38 96 32 94 C26 92 32 78 32 70 C30 64 14 58 14 52 C14 46 32 46 38 42 C42 36 46 18 50 18Z" />,
        detail: <g stroke={p.accent} strokeWidth="1.5" fill="none" opacity="0.6"><path d="M50 24 V76 M20 52 L80 52 M34 88 L50 60 L66 88" /></g>,
      };
    case 'spiky':
      return {
        path: (
          <path d="M50 20 l5 8 l8 -5 l1 9 l9 -2 l-3 9 l9 2 l-6 7 l7 5 l-8 4 l5 8 l-9 1 l1 9 l-8 -3 l-2 9 l-7 -6 l-5 8 l-5 -8 l-7 6 l-2 -9 l-8 3 l1 -9 l-9 -1 l5 -8 l-8 -4 l7 -5 l-6 -7 l9 -2 l-3 -9 l9 2 l1 -9 l8 5z" />
        ),
        detail: <circle cx="50" cy="58" r="20" fill={p.accent} opacity="0.25" />,
      };
    case 'long':
      return {
        path: <rect x="40" y="16" width="24" height="76" rx="12" transform="rotate(22 52 54)" />,
        detail: (
          <g fill={p.accent} opacity="0.45">
            {dots([[56, 30], [50, 44], [60, 50], [46, 60], [54, 68], [40, 76]], 1.5)}
          </g>
        ),
      };
    case 'pod':
      return {
        path: <path d="M14 48 C20 40 32 44 40 40 C50 34 60 40 70 38 C80 36 88 42 88 50 C88 58 80 62 70 60 C60 58 50 66 40 62 C30 58 20 62 14 56 C12 53 12 51 14 48Z" />,
        detail: <g fill={p.dark} opacity="0.35">{dots([[30, 51], [44, 50], [58, 49], [72, 49]], 4)}</g>,
      };
    case 'tomato':
      return {
        path: <path d="M50 34 C70 30 86 42 85 60 C84 78 68 88 50 88 C32 88 16 78 15 60 C14 42 30 30 50 34Z" />,
        detail: (
          <g stroke={p.dark} strokeWidth="1.4" fill="none" opacity="0.35">
            <path d="M38 36 C30 50 30 72 38 86 M62 36 C70 50 70 72 62 86" />
          </g>
        ),
        top: (
          <g>
            <path d="M50 30 v-7" stroke={greenDark} strokeWidth="3" strokeLinecap="round" />
            <path d="M50 36 l4 -6 l9 -3 l-6 7 l10 3 l-11 1 l2 8 l-8 -6 l-8 6 l2 -8 l-11 -1 l10 -3 l-6 -7 l9 3z" fill={green} stroke={greenDark} strokeWidth="1" strokeLinejoin="round" />
          </g>
        ),
      };
    case 'pepper':
      return {
        path: <path d="M30 36 C30 30 40 28 50 32 C60 28 70 30 70 36 C80 40 82 56 78 70 C76 82 66 88 58 86 C55 90 45 90 42 86 C34 88 24 82 22 70 C18 56 20 40 30 36Z" />,
        detail: (
          <g stroke={p.dark} strokeWidth="1.8" fill="none" opacity="0.45">
            <path d="M42 36 C38 54 38 72 42 86 M58 36 C62 54 62 72 58 86" />
          </g>
        ),
        top: (
          <g>
            <ellipse cx="50" cy="33" rx="11" ry="4.5" fill={green} />
            <path d="M50 32 c0 -7 3 -11 10 -13" stroke={greenDark} strokeWidth="5" fill="none" strokeLinecap="round" />
          </g>
        ),
      };
    case 'pomegranate':
      return {
        path: <path d="M41 33 L38 19 L45 25 L50 16 L55 25 L62 19 L59 33 C74 36 84 46 83 62 C82 78 68 88 50 88 C32 88 18 78 17 62 C16 46 26 36 41 33Z" />,
        detail: (
          <g fill={p.accent} opacity="0.35">
            {dots([[40, 60], [50, 66], [60, 60], [45, 74], [56, 74]], 2.2)}
          </g>
        ),
      };
    case 'cherry':
      return {
        path: (
          <g>
            <circle cx="35" cy="68" r="17" />
            <circle cx="66" cy="72" r="16" />
          </g>
        ),
        detail: <g fill="#fff" opacity="0.25">{dots([[29, 62], [60, 66]], 3.5)}</g>,
        top: (
          <g fill="none" stroke={stem} strokeWidth="2.5" strokeLinecap="round">
            <path d="M36 52 Q42 30 58 18" />
            <path d="M65 57 Q62 36 58 18" />
            <path d="M58 18 c6 -8 16 -8 20 -3 c-5 6 -14 7 -20 3z" fill={green} stroke="none" />
          </g>
        ),
      };
    case 'pumpkin':
      return {
        path: <path d="M50 36 C60 30 70 32 76 38 C86 40 92 54 90 66 C88 80 76 88 64 86 C58 90 42 90 36 86 C24 88 12 80 10 66 C8 54 14 40 24 38 C30 32 40 30 50 36Z" />,
        detail: (
          <g stroke={p.dark} strokeWidth="2" fill="none" opacity="0.5">
            <path d="M50 38 C46 54 46 74 50 88 M36 40 C26 54 26 74 36 86 M64 40 C74 54 74 74 64 86" />
          </g>
        ),
        top: <path d="M47 37 L45 24 Q50 21 55 24 L53 37Z" fill={p.sil ? 'var(--silhouette-2)' : '#6b7a32'} />,
      };
    case 'persimmon':
      return {
        path: <path d="M50 38 C70 34 86 46 85 63 C84 78 68 86 50 86 C32 86 16 78 15 63 C14 46 30 34 50 38Z" />,
        detail: <path d="M50 40 C46 56 46 72 50 86" stroke={p.dark} strokeWidth="1.2" fill="none" opacity="0.3" />,
        top: (
          <g fill={green} stroke={greenDark} strokeWidth="1">
            <path d="M50 38 C40 30 30 33 32 40 C38 41 45 41 50 38Z" />
            <path d="M50 38 C60 30 70 33 68 40 C62 41 55 41 50 38Z" />
            <path d="M50 38 C44 34 46 26 50 26 C54 26 56 34 50 38Z" />
            <rect x="48" y="30" width="4" height="6" rx="1.5" fill={stem} stroke="none" />
          </g>
        ),
      };
    case 'stone':
      return {
        path: <path d="M50 27 C68 23 84 37 82 58 C80 78 66 88 50 88 C34 88 20 78 18 58 C16 37 32 23 50 27Z" />,
        detail: (
          <g>
            <path d="M52 28 C40 44 40 70 50 88" stroke={p.dark} strokeWidth="2" fill="none" opacity="0.55" />
          </g>
        ),
      };
    case 'date':
      return {
        path: <path d="M38 30 C44 22 56 22 62 30 C70 42 70 70 62 82 C56 90 44 90 38 82 C30 70 30 42 38 30Z" />,
        detail: (
          <g stroke={p.dark} strokeWidth="1.3" fill="none" opacity="0.5">
            <path d="M42 40 q6 3 4 10 M56 46 q-5 4 -2 10 M44 62 q6 2 5 9 M57 66 q-4 4 -2 9" />
          </g>
        ),
        top: <path d="M45 27 q5 -7 10 0" fill={p.sil ? 'var(--silhouette-2)' : '#c9a36a'} />,
      };
    case 'kiwi':
      return {
        path: <circle cx="50" cy="56" r="34" />,
        detail: (
          <g>
            <circle cx="50" cy="56" r="29" fill={p.accent} />
            <ellipse cx="50" cy="56" rx="9" ry="6" fill="#fbf6e4" />
            <g fill="#2a1f14">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((i) => {
                const a = (i / 14) * Math.PI * 2;
                return <ellipse key={i} cx={50 + Math.cos(a) * 15} cy={56 + Math.sin(a) * 11} rx="1.3" ry="2.2" transform={`rotate(${(a * 180) / Math.PI + 90} ${50 + Math.cos(a) * 15} ${56 + Math.sin(a) * 11})`} />;
              })}
            </g>
          </g>
        ),
      };
    case 'mangosteen':
      return {
        path: <circle cx="50" cy="60" r="29" />,
        detail: <circle cx="50" cy="78" r="4" fill={p.dark} opacity="0.6" />,
        top: (
          <g fill={green} stroke={greenDark} strokeWidth="1">
            <ellipse cx="38" cy="34" rx="10" ry="6" transform="rotate(-20 38 34)" />
            <ellipse cx="62" cy="34" rx="10" ry="6" transform="rotate(20 62 34)" />
            <ellipse cx="44" cy="30" rx="8" ry="6" />
            <ellipse cx="56" cy="30" rx="8" ry="6" />
            <rect x="47.5" y="18" width="5" height="10" rx="2" fill={stem} stroke="none" />
          </g>
        ),
      };
    case 'dragon':
      return {
        path: (
          <path d="M50 22 C66 22 80 38 78 58 C76 78 64 90 50 90 C36 90 24 78 22 58 C20 38 34 22 50 22Z" />
        ),
        detail: (
          <g fill={p.accent}>
            <path d="M28 44 q-10 -6 -8 -14 q6 8 14 8z" />
            <path d="M72 44 q10 -6 8 -14 q-6 8 -14 8z" />
            <path d="M24 66 q-10 0 -12 -8 q8 4 14 0z" />
            <path d="M76 66 q10 0 12 -8 q-8 4 -14 0z" />
            <path d="M40 30 q-4 -10 2 -14 q2 8 6 10z" />
            <path d="M60 30 q4 -10 -2 -14 q-2 8 -6 10z" />
            <path d="M38 80 q-8 6 -14 2 q8 -2 10 -8z" />
            <path d="M62 80 q8 6 14 2 q-8 -2 -10 -8z" />
            <path d="M50 52 q-6 -10 0 -16 q6 6 0 16z" opacity="0.8" />
          </g>
        ),
      };
  }
}

function dots(points: [number, number][], r: number) {
  return points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} />);
}

