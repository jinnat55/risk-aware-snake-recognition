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

export const synonymsUrl = (key) => `${GBIF_API}/species/${key}/synonyms?limit=100`;

/** Binomial, lower case: "Naja naja naja (Linnaeus)" -> "naja naja". Used to compare names. */
export const binomial = (s) => String(s ?? '').trim().toLowerCase().replace(/[_\s]+/g, ' ').split(' ').slice(0, 2).join(' ');

/** GET JSON with one retry on 429/5xx. Mock fetches without `ok` are treated as OK. */
async function getJson(url, fetchImpl, sleep) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetchImpl(url);
    const status = res.status ?? 200;
    if ((status === 429 || status >= 500) && attempt < 2) {
      await sleep(2000 * (attempt + 1));
      continue;
    }
    if (res.ok === false) throw new Error(`HTTP ${status}`);
    return res.json();
  }
}

/**
 * Fetch candidates for one species.
 * Synonyms: GBIF may treat the checklist name as a synonym (e.g. Xenochrophis piscator -> Fowlea piscator).
 * We search occurrences under the ACCEPTED taxon, and record the checklist name, the matched name, the
 * accepted name and the accepted taxon's synonyms, so the open-question condition can accept any of them.
 * Returns {images, error, retryable, taxonKey, matched, status, acceptedName, synonyms}.
 */
export async function discoverSpecies({ species, region, fetchImpl = (...a) => fetch(...a), sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  try {
    const m = await getJson(matchUrl(species), fetchImpl, sleep);
    if (!m?.usageKey || m.matchType === 'NONE') {
      return { images: [], error: 'No GBIF match', retryable: false, taxonKey: null, matched: m?.scientificName ?? null };
    }
    const isSynonym = m.synonym === true || /SYNONYM/i.test(String(m.status ?? ''));
    const taxonKey = isSynonym ? m.acceptedUsageKey ?? m.speciesKey ?? m.usageKey : m.usageKey;
    let acceptedName = isSynonym ? m.species ?? null : m.canonicalName ?? m.species ?? species;
    let synonyms = [];
    try {
      const syn = await getJson(synonymsUrl(taxonKey), fetchImpl, sleep);
      synonyms = [...new Set((syn?.results ?? []).map((x) => x.canonicalName ?? x.species).filter(Boolean))];
    } catch {
      /* synonyms are optional */
    }
    if (isSynonym && !acceptedName) {
      try {
        const a = await getJson(`${GBIF_API}/species/${taxonKey}`, fetchImpl, sleep);
        acceptedName = a?.canonicalName ?? a?.scientificName ?? null;
      } catch {
        /* leave null */
      }
    }
    const r = await getJson(occurrenceUrl(taxonKey, region), fetchImpl, sleep);
    return {
      images: pickImages(r?.results ?? []),
      error: null,
      retryable: false,
      taxonKey,
      matched: m.scientificName ?? null,
      status: m.status ?? null,
      acceptedName,
      synonyms,
      candidates: (r?.results ?? []).length,
    };
  } catch (e) {
    return { images: [], error: `GBIF request failed (${e?.message ?? 'network'})`, retryable: true, taxonKey: null, matched: null };
  }
}
