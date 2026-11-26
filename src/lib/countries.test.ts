import { describe, expect, it } from 'vitest';
import { REGIONS } from '../catalog/types';
import { COUNTRIES, flagOf, getCountry, guessCountry, regionOfCountry, searchCountries } from './countries';

describe('countries', () => {
  it('covers every UN member-sized list with unique codes', () => {
    expect(COUNTRIES.length).toBeGreaterThanOrEqual(190);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(COUNTRIES.length);
    for (const c of COUNTRIES) expect(REGIONS).toContain(c.region);
  });

  it('knows hemispheres and regions', () => {
    expect(getCountry('AU')).toMatchObject({ hemisphere: 'south', region: 'oceania' });
    expect(getCountry('gb')).toMatchObject({ hemisphere: 'north', region: 'europe-med' });
    expect(getCountry('BR')).toMatchObject({ hemisphere: 'south', region: 'americas', nearEquator: true });
    expect(regionOfCountry('IN')).toBe('south-asia');
    expect(regionOfCountry('EG')).toBe('africa');
    expect(regionOfCountry(undefined)).toBeUndefined();
  });

  it('uses readable names and flags', () => {
    expect(getCountry('US')?.name).toBe('United States');
    expect(flagOf('JP')).toBe('🇯🇵');
  });

  it('guesses from language settings', () => {
    expect(guessCountry(['en-NZ', 'en'])?.code).toBe('NZ');
    expect(guessCountry(['pt-BR'])?.code).toBe('BR');
    expect(guessCountry(['ja'])?.code).toBe('JP');
    expect(guessCountry([])).toBeUndefined();
  });

  it('searches by name start, then contains, ignoring accents', () => {
    expect(searchCountries('new')[0]?.code).toBe('NZ');
    expect(searchCountries('cote').map((c) => c.code)).toContain('CI');
    expect(searchCountries('kingdom').map((c) => c.code)).toContain('GB');
  });
});
