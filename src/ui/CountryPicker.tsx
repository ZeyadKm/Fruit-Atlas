import { useMemo, useState } from 'react';
import type { Hemisphere } from '../db/db';
import { getCountry, searchCountries, type Country } from '../lib/countries';

interface Props {
  country: string | null;
  hemisphere: Hemisphere;
  onCountry: (c: Country) => void;
  onHemisphere: (h: Hemisphere) => void;
  /** Show the guessed country as a one-tap suggestion. */
  suggestion?: Country;
  listClassName?: string;
}

/** Searchable country list with flags; picking one sets the hemisphere, with an override near the equator. */
export function CountryPicker({ country, hemisphere, onCountry, onHemisphere, suggestion, listClassName = 'max-h-72' }: Props) {
  const [q, setQ] = useState('');
  const selected = getCountry(country);
  const results = useMemo(() => searchCountries(q), [q]);

  return (
    <div>
      {selected ? (
        <div className="flex items-center gap-3 rounded-2xl border-2 border-primary bg-primary-soft px-4 py-3">
          <span className="text-3xl" aria-hidden>
            {selected.flag}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold leading-tight">{selected.name}</p>
            <p className="text-sm text-ink-2">{hemisphere === 'south' ? 'Southern' : 'Northern'} hemisphere seasons</p>
          </div>
          <button type="button" onClick={() => onCountry({ ...selected, code: '' } as Country)} className="min-h-11 px-2 text-sm font-semibold text-ink underline underline-offset-2">
            Change
          </button>
        </div>
      ) : (
        <>
          {suggestion && !q && (
            <button type="button" onClick={() => onCountry(suggestion)} className="mb-2 flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 text-left">
              <span className="text-2xl" aria-hidden>
                {suggestion.flag}
              </span>
              <span className="flex-1 font-semibold">{suggestion.name}</span>
              <span className="text-sm text-ink-2">Suggested</span>
            </button>
          )}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search countries"
            aria-label="Search countries"
            className="min-h-12 w-full rounded-2xl border border-line bg-surface px-4 outline-none focus:border-primary focus-visible:outline-none"
            autoComplete="country-name"
          />
          <ul className={`mt-2 overflow-y-auto rounded-2xl border border-line bg-surface ${listClassName}`} aria-label="Countries">
            {results.length === 0 && <li className="px-4 py-3 text-sm text-ink-2">No country matches “{q}”.</li>}
            {results.map((c, i) => (
              <li key={c.code} className={i ? 'border-t border-line' : ''}>
                <button type="button" onClick={() => onCountry(c)} className="flex min-h-12 w-full items-center gap-3 px-4 text-left">
                  <span className="text-xl" aria-hidden>
                    {c.flag}
                  </span>
                  <span className="font-semibold">{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {selected?.nearEquator && (
        <div className="mt-3">
          <p className="text-sm text-ink-2">{selected.name} sits near the equator. Which seasons match where you live?</p>
          <div className="mt-2 flex rounded-xl bg-surface-2 p-1" role="radiogroup" aria-label="Hemisphere">
            {(['north', 'south'] as const).map((h) => (
              <button key={h} type="button" role="radio" aria-checked={hemisphere === h} onClick={() => onHemisphere(h)} className={`min-h-11 flex-1 rounded-lg text-sm font-bold ${hemisphere === h ? 'bg-surface text-ink shadow-card' : 'text-ink-2'}`}>
                {h === 'north' ? 'Northern' : 'Southern'}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
