/** Benchmark configuration. Everything here is fixed so a run can be reproduced. */
export const GBIF_API = 'https://api.gbif.org/v1';
export const INAT_DATASET_KEY = '50c9509d-22c7-4a22-a47d-8c48425ef4a7'; // iNaturalist research-grade observations
export const MEDIA_HOST = 'inaturalist-open-data';
export const OCCURRENCE_LIMIT = 60;
export const IMAGES_PER_SPECIES = 2;
export const THROTTLE_MS = 4000;

export const REGION_COUNTRIES = Object.freeze({
  south_asia: ['IN', 'BD', 'LK', 'NP'],
  sub_saharan_africa: ['ZA', 'KE', 'TZ', 'NG', 'GH', 'ZW', 'UG', 'BW', 'NA'],
  latin_america: ['CR', 'BR', 'MX', 'CO', 'EC', 'PA', 'NI', 'HN', 'GT', 'PE'],
});

export const SCHEMA_VERSION = 1;
