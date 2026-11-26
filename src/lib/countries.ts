import type { Region } from '../catalog/types';
import type { Hemisphere } from '../db/db';

/**
 * Countries for "Where are you from?": ISO 3166 code, hemisphere (by the capital's
 * latitude) and the Atlas origin region the country sits in. Names come from the
 * browser (Intl.DisplayNames), so they appear in the viewer's own language.
 */
const RAW: Record<string, string> = {
  am: 'AG:N AR:S BS:N BB:N BZ:N BO:S BR:S CA:N CL:S CO:N CR:N CU:N DM:N DO:N EC:S SV:N GD:N GT:N GY:N HT:N HN:N JM:N MX:N NI:N PA:N PY:S PE:S KN:N LC:N VC:N SR:N TT:N US:N UY:S VE:N PR:N',
  eu: 'AD:N AT:N BY:N BE:N BA:N BG:N HR:N CY:N CZ:N DK:N EE:N FI:N FR:N DE:N GR:N HU:N IS:N IE:N IT:N XK:N LV:N LI:N LT:N LU:N MT:N MD:N MC:N ME:N NL:N MK:N NO:N PL:N PT:N RO:N RU:N SM:N RS:N SK:N SI:N ES:N SE:N CH:N UA:N GB:N VA:N',
  af: 'DZ:N AO:S BJ:N BW:S BF:N BI:S CV:N CM:N CF:N TD:N KM:S CG:S CD:S CI:N DJ:N EG:N GQ:N ER:N SZ:S ET:N GA:N GM:N GH:N GN:N GW:N KE:S LS:S LR:N LY:N MG:S MW:S ML:N MR:N MU:S MA:N MZ:S NA:S NE:N NG:N RW:S ST:N SN:N SC:S SL:N SO:N ZA:S SS:N SD:N TZ:S TG:N TN:N UG:N ZM:S ZW:S',
  mc: 'AF:N AM:N AZ:N BH:N GE:N IR:N IQ:N IL:N JO:N KZ:N KW:N KG:N LB:N OM:N PS:N QA:N SA:N SY:N TJ:N TR:N TM:N AE:N UZ:N YE:N',
  sa: 'BD:N BT:N IN:N MV:N NP:N PK:N LK:N',
  ea: 'BN:N KH:N CN:N HK:N ID:S JP:N LA:N MO:N MY:N MN:N MM:N KP:N KR:N PH:N SG:N TW:N TH:N TL:S VN:N',
  oc: 'AU:S FJ:S KI:N MH:N FM:N NR:S NZ:S PW:N PG:S WS:S SB:S TO:S TV:S VU:S',
};

const REGION_OF_KEY: Record<string, Region> = {
  am: 'americas',
  eu: 'europe-med',
  af: 'africa',
  mc: 'mideast-central-asia',
  sa: 'south-asia',
  ea: 'east-se-asia',
  oc: 'oceania',
};

/** Countries close to the equator, where the hemisphere is worth confirming. */
const EQUATORIAL = new Set(['BR', 'CO', 'EC', 'KE', 'UG', 'CD', 'CG', 'GA', 'SO', 'ID', 'MY', 'SG', 'KI', 'NR', 'ST', 'GQ', 'TZ', 'RW', 'BI', 'PE', 'VE', 'MV', 'PG', 'SB', 'TL']);

export interface Country {
  code: string;
  name: string;
  flag: string;
  hemisphere: Hemisphere;
  region: Region;
  /** Straddles or sits near the equator: let the person confirm their hemisphere. */
  nearEquator: boolean;
}

const names = (() => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    return null;
  }
})();

/** Flag emoji from an ISO 3166 alpha-2 code (regional indicator letters). */
export function flagOf(code: string): string {
  if (code === 'XK') return '🇽🇰';
  return [...code.toUpperCase()].map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join('');
}

function nameOf(code: string): string {
  if (code === 'XK') return 'Kosovo';
  try {
    return names?.of(code) ?? code;
  } catch {
    return code;
  }
}

export const COUNTRIES: readonly Country[] = Object.entries(RAW)
  .flatMap(([key, list]) =>
    list.split(' ').map((entry) => {
      const [code = '', h] = entry.split(':');
      return { code, name: nameOf(code), flag: flagOf(code), hemisphere: (h === 'S' ? 'south' : 'north') as Hemisphere, region: REGION_OF_KEY[key]!, nearEquator: EQUATORIAL.has(code) };
    }),
  )
  .sort((a, b) => a.name.localeCompare(b.name));

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function getCountry(code: string | undefined | null): Country | undefined {
  return code ? BY_CODE.get(code.toUpperCase()) : undefined;
}

/** Atlas origin region for a country code (used for "from your part of the world"). */
export function regionOfCountry(code: string | undefined | null): Region | undefined {
  return getCountry(code)?.region;
}

/** Best guess from the browser's language settings (e.g. "en-GB" → GB). */
export function guessCountry(languages: readonly string[] = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []): Country | undefined {
  for (const tag of languages) {
    try {
      const region = new Intl.Locale(tag).maximize().region;
      const c = getCountry(region);
      if (c) return c;
    } catch {
      /* ignore malformed tags */
    }
  }
  return undefined;
}

/** Case- and accent-insensitive search by name or code. */
export function searchCountries(q: string): Country[] {
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const term = norm(q.trim());
  if (!term) return [...COUNTRIES];
  const starts = COUNTRIES.filter((c) => norm(c.name).startsWith(term) || c.code.toLowerCase() === term);
  const contains = COUNTRIES.filter((c) => !starts.includes(c) && norm(c.name).includes(term));
  return [...starts, ...contains];
}
