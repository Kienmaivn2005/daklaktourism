import {
  heroImage,
  siteUrl,
  type CatalogCategory,
  type CatalogFacet,
  type CatalogItem,
  type SiteLocation,
} from './catalog';

export type LiveCatalog = {
  items: CatalogItem[];
  locations: SiteLocation[];
  updatedAt: string | null;
};

const categories: CatalogCategory[] = [
  'destination',
  'hotel',
  'tour',
  'activity',
  'service',
  'article',
];

const endpoint = `${siteUrl}/wp-json/daklak-tourism/v1/catalog`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function siteAsset(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || value.length === 0) return fallback;

  try {
    const url = new URL(value, siteUrl);
    return url.protocol === 'https:' && url.origin === siteUrl
      ? url.toString()
      : fallback;
  } catch {
    return fallback;
  }
}

function parseFacet(value: unknown): CatalogFacet | null {
  if (!isRecord(value)) return null;

  const { id, taxonomy, group, slug, name } = value;
  if (
    typeof id !== 'number' ||
    typeof taxonomy !== 'string' ||
    typeof group !== 'string' ||
    typeof slug !== 'string' ||
    typeof name !== 'string'
  ) {
    return null;
  }

  return { id, taxonomy, group, slug, name };
}

function parseItem(value: unknown): CatalogItem | null {
  if (!isRecord(value)) return null;

  const { id, title, href, category } = value;
  if (
    typeof id !== 'string' ||
    typeof title !== 'string' ||
    typeof href !== 'string' ||
    typeof category !== 'string' ||
    !categories.includes(category as CatalogCategory)
  ) {
    return null;
  }

  const facets = Array.isArray(value.facets)
    ? value.facets.map(parseFacet).filter((facet): facet is CatalogFacet => facet !== null)
    : [];
  const price = typeof value.price === 'number' && Number.isFinite(value.price)
    ? value.price
    : undefined;
  const rating =
    typeof value.rating === 'number' && Number.isFinite(value.rating)
      ? value.rating
      : undefined;
  const stars =
    typeof value.stars === 'number' && Number.isFinite(value.stars)
      ? value.stars
      : undefined;

  return {
    id,
    title,
    href: siteAsset(href, siteUrl),
    image: siteAsset(value.image, heroImage),
    category: category as CatalogCategory,
    excerpt: typeof value.excerpt === 'string' ? value.excerpt : undefined,
    facets,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : undefined,
    publishedAt: typeof value.publishedAt === 'string' ? value.publishedAt : undefined,
    price,
    rating,
    stars,
  };
}

function parseLocation(value: unknown): SiteLocation | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== 'number' ||
    typeof value.name !== 'string' ||
    typeof value.slug !== 'string'
  ) {
    return null;
  }

  return { id: value.id, name: value.name, slug: value.slug };
}

export async function fetchLiveCatalog(): Promise<LiveCatalog> {
  const response = await fetch(`${endpoint}?_=${Date.now()}`, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`WordPress catalog API returned ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!isRecord(payload) || !Array.isArray(payload.items)) {
    throw new Error('WordPress catalog API returned an invalid response');
  }

  const items = payload.items
    .map(parseItem)
    .filter((item): item is CatalogItem => item !== null);
  if (items.length !== payload.items.length) {
    throw new Error('WordPress catalog API contains invalid items');
  }

  const locations = Array.isArray(payload.locations)
    ? payload.locations
        .map(parseLocation)
        .filter((location): location is SiteLocation => location !== null)
    : [];

  return {
    items,
    locations,
    updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : null,
  };
}
