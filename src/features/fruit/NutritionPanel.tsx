import type { FruitData } from '../../catalog';
import { NUTRITION, type Nutrition } from '../../catalog/nutrition.data';

/** US FDA Daily Values for adults, used for the "% of a day" bars. */
const DAILY = { vitC: 90, potassium: 4700, vitA: 900, folate: 400, fiber: 28 } as const;

const MICROS: { key: 'vitC' | 'potassium' | 'vitA' | 'folate'; label: string; phrase: string; unit: string }[] = [
  { key: 'vitC', label: 'Vitamin C', phrase: 'vitamin C', unit: 'mg' },
  { key: 'potassium', label: 'Potassium', phrase: 'potassium', unit: 'mg' },
  { key: 'vitA', label: 'Vitamin A', phrase: 'vitamin A', unit: 'µg' },
  { key: 'folate', label: 'Folate', phrase: 'folate', unit: 'µg' },
];

const fmt = (n: number) => (n >= 10 || Number.isInteger(n) ? Math.round(n).toString() : n.toFixed(1));
const pct = (n: number, daily: number) => Math.round((n / daily) * 100);

/** The one thing worth saying first, from the numbers themselves. */
function headline(n: Nutrition): string | undefined {
  const ranked = [
    ...MICROS.filter((m) => n[m.key] !== undefined).map((m) => ({ label: m.phrase, p: pct(n[m.key]!, DAILY[m.key]) })),
    ...(n.fiber !== undefined ? [{ label: 'fibre', p: pct(n.fiber, DAILY.fiber) }] : []),
  ].sort((a, b) => b.p - a.p);
  const top = ranked[0];
  if (top && top.p >= 20) return `Rich in ${top.label}: 100 g gives ${top.p}% of what you need in a day.`;
  if (n.kcal !== undefined && n.kcal < 40) return `Light: about ${fmt(n.kcal)} kcal per 100 g, mostly water.`;
  return undefined;
}

/** Nutrition per 100 g from a food-composition database, plus the catalogue's "good source of" highlights. */
export function NutritionPanel({ fruit }: { fruit: FruitData }) {
  const n = NUTRITION[fruit.id];
  if (!n && fruit.nutrition.length === 0) return null;
  const line = n && headline(n);
  const macros = n
    ? ([
        ['kcal', n.kcal, '', 'Energy'],
        ['carbs', n.carbs, 'g', 'Carbs'],
        ['fibre', n.fiber, 'g', 'Fibre'],
        ['protein', n.protein, 'g', 'Protein'],
      ] as const).filter(([, v]) => v !== undefined)
    : [];

  return (
    <section className="mt-5" aria-labelledby="nutrition">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id="nutrition" className="font-display text-lg font-semibold">
          Nutrition
        </h2>
        {n && <span className="text-sm text-ink-2">per 100 g, raw</span>}
      </div>
      <div className="rounded-2xl border border-line bg-surface p-4">
        {line && <p className="mb-3 rounded-xl bg-leaf-soft px-3 py-2 text-sm font-semibold text-leaf">{line}</p>}

        {n ? (
          <>
            <dl className="grid gap-2 text-center" style={{ gridTemplateColumns: `repeat(${macros.length}, minmax(0, 1fr))` }}>
              {macros.map(([key, v, unit, label]) => (
                <div key={key} className="flex flex-col-reverse rounded-xl bg-surface-2 px-1 py-2">
                  <dt className="text-xs text-ink-2">{key === 'kcal' ? 'kcal' : label}</dt>
                  <dd className="font-display text-lg leading-tight font-semibold tabular-nums">
                    {fmt(v!)}
                    {unit && <span className="text-sm font-normal text-ink-2"> {unit}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            {(n.sugars !== undefined || n.fat !== undefined) && (
              <p className="mt-2 text-sm text-ink-2">
                {[n.sugars !== undefined && `of which sugars ${fmt(n.sugars)} g`, n.fat !== undefined && `fat ${fmt(n.fat)} g`].filter(Boolean).join(' · ')}
              </p>
            )}

            {MICROS.some((m) => n[m.key] !== undefined) && (
              <table className="mt-4 w-full table-fixed text-sm">
                <colgroup>
                  <col className="w-[34%]" />
                  <col className="w-[24%]" />
                  <col />
                </colgroup>
                <caption className="sr-only">Vitamins and minerals per 100 g, with the share of an adult’s daily value</caption>
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Nutrient</th>
                    <th scope="col">Amount</th>
                    <th scope="col">Share of a day</th>
                  </tr>
                </thead>
                <tbody>
                  {MICROS.filter((m) => n[m.key] !== undefined).map((m) => {
                    const v = n[m.key]!;
                    const p = pct(v, DAILY[m.key]);
                    return (
                      <tr key={m.key} className="border-t border-line first:border-t-0">
                        <th scope="row" className="py-2 pr-2 text-left font-semibold">
                          {m.label}
                        </th>
                        <td className="py-2 pr-3 text-right whitespace-nowrap text-ink-2 tabular-nums">
                          {fmt(v)} {m.unit}
                        </td>
                        <td className="py-2">
                          <div className="flex items-center gap-2">
                            <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                              <span className="block h-full rounded-full bg-leaf" style={{ width: `${Math.min(p, 100)}%` }} />
                            </span>
                            <span className="w-11 text-right font-semibold tabular-nums">{p}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </>
        ) : (
          <p className="text-sm text-ink-2">Detailed numbers for {fruit.name} aren’t in the food databases we use yet.</p>
        )}

        {fruit.nutrition.length > 0 && (
          <div className={n ? 'mt-4 border-t border-line pt-3' : 'mt-3'}>
            <p className="text-xs font-bold tracking-wide text-ink-2 uppercase">Good source of</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {fruit.nutrition.map((x) => (
                <li key={x} className="rounded-full bg-leaf-soft px-3 py-1 text-sm font-semibold text-leaf">
                  {x}
                </li>
              ))}
            </ul>
          </div>
        )}

        {n && (
          <p className="mt-3 text-xs text-ink-2">
            % of a day uses adult daily values. Source: {n.source}, “{n.sourceName.replace(/\s*\(Includes foods for USDA's Food Distribution Program\)/, '')}”
            {n.source === 'USDA FoodData Central' && (
              <>
                {' '}
                (
                <a className="underline underline-offset-2" href={`https://fdc.nal.usda.gov/food-details/${n.sourceId}/nutrients`} target="_blank" rel="noreferrer">
                  FDC {n.sourceId}
                </a>
                )
              </>
            )}
            .
          </p>
        )}
      </div>
    </section>
  );
}
