/**
 * GBIF image discovery for the benchmark. Selection is deterministic:
 * sort by GBIF occurrence key, keep inaturalist-open-data images with a CC
 * license, take the first N with distinct observers.
 */
import { GBIF_API, INAT_DATASET_KEY, MEDIA_HOST, OCCURRENCE_LIMIT, IMAGES_PER_SPECIES, REGION_COUNTRIES } from './config.js';

export const matchUrl = (name) => `${GBIF_API}/species/match?strict=true&name=${encodeURIComponent(name)}`;

export function occurrenceUrl(taxonKey, region) {
  const q = new URLSearchParams();
  q.set('taxonKey', String(taxonKey));
  q.set('mediaType', 'StillImage');
  q.set('datasetKey', INAT_DATASET_KEY);
  for (const c of REGION_COUNTRIES[region] ?? []) q.append('country', c);
  q.set('limit', String(OCCURRENCE_LIMIT));
  return `${GBIF_API}/occurrence/search?${q}`;
}

/** .../photos/123/original.jpeg -> .../photos/123/medium.jpeg */
export function mediumUrl(identifier) {
  return String(identifier).replace(/\/(original|large|medium|small|square)\.(\w+)(\?.*)?$/, '/medium.$2');
}

export function licenseLabel(url) {
  const u = String(url ?? '');
  const m = u.match(/creativecommons\.org\/licenses\/([a-z-]+)\/([\d.]+)/i);
  if (m) return `CC ${m[1].toUpperCase()} ${m[2]}`;
  if (/publicdomain\/zero|cc0/i.test(u)) return 'CC0';
  return u || null;
}

const isCc = (lic) => /creativecommons|cc0|^cc[- ]/i.test(String(lic ?? ''));

/** Pure selection from GBIF occurrence results. */
export function pickImages(results, n = IMAGES_PER_SPECIES) {
  const sorted = [...results].sort((a, b) => Number(a.key) - Number(b.key));
  const out = [];
  const seen = new Set();
  for (const occ of sorted) {
    const media = (occ.media ?? []).find(
      (m) => String(m.identifier ?? '').includes(MEDIA_HOST) && isCc(m.license ?? occ.license)
    );
    if (!media) continue;
    const observer = String(occ.recordedBy ?? media.creator ?? media.rightsHolder ?? '').trim();
    if (!observer || seen.has(observer.toLowerCase())) continue;
    seen.add(observer.toLowerCase());
    const licenseUrl = media.license ?? occ.license;
    out.push({
      gbifKey: occ.key,
      taxonKey: occ.taxonKey ?? occ.speciesKey ?? null,
      observer,
      rightsHolder: media.rightsHolder ?? occ.rightsHolder ?? observer,
      license: licenseLabel(licenseUrl),
      licenseUrl,
      inatObsId: occ.catalogNumber ?? null,
      sourceUrl: media.references ?? occ.references ?? null,
      occurrenceUrl: `https://www.gbif.org/occurrence/${occ.key}`,
      url: mediumUrl(media.identifier),
    });
    if (out.length >= n) break;
  }
  return out;
}

/** Fetch candidates for one species. Returns {images, error, taxonKey, matched}. */
export async function discoverSpecies({ species, region, fetchImpl = (...a) => fetch(...a) }) {
  try {
    const m = await (await fetchImpl(matchUrl(species))).json();
    const taxonKey = m.usageKey ?? m.speciesKey;
    if (!taxonKey || m.matchType === 'NONE') return { images: [], error: 'No GBIF match', taxonKey: null, matched: m.scientificName ?? null };
    const r = await (await fetchImpl(occurrenceUrl(taxonKey, region))).json();
    return { images: pickImages(r.results ?? []), error: null, taxonKey, matched: m.scientificName ?? null, candidates: (r.results ?? []).length };
  } catch (e) {
    return { images: [], error: `GBIF request failed (${e?.message ?? 'network'})`, taxonKey: null, matched: null };
  }
}
