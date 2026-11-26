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
};

/**
 * Original procedural fruit illustration. One soft, flat style for every fruit:
 * body + darker underside + highlight + per-shape detail, optional leaf.
 * Silhouette mode keeps only the outline shape in a single flat colour.
 */
export function FruitArt({ art, silhouette = false, size = '100%', className, title }: Props) {
  const uid = useId().replace(/:/g, '');
  const clip = `clip-${uid}`;
  const sil = silhouette;
  const body = sil ? 'var(--silhouette)' : art.body;
  const dark = sil ? 'var(--silhouette)' : shade(art.body, 0.22);
  const accent = sil ? 'var(--silhouette-2)' : art.accent;
  const outline = sil ? 'var(--silhouette-2)' : shade(art.body, 0.38);

  const { path, detail } = shapeParts(art.shape, { body, dark, accent, outline, sil });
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
      {art.leaf && art.shape !== 'pineapple' && <Leaf x={tx} y={ty} sil={sil} />}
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

function shapeParts(shape: Shape, p: Paint): { path: ReactNode; detail: ReactNode } {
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

