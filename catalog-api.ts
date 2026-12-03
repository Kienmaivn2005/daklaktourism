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
  catalogSyncError: string | null;
  articleSyncError: string | null;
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
const wordpressPostsEndpoint = `${siteUrl}/wp-json/wp/v2/posts`;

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

function decodeHtmlEntities(value: string): string {
  const namedEntities: Record<string, string> = {
    amp: '&',
    apos: "'",
    hellip: '…',
    ldquo: '“',
    lsquo: '‘',
    mdash: '—',
    nbsp: ' ',
    ndash: '–',
    quot: '"',
    rdquo: '”',
    rsquo: '’',
  };

  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    const normalized = entity.toLowerCase();
    if (normalized.startsWith('#')) {
      const codePoint = normalized.startsWith('#x')
        ? Number.parseInt(normalized.slice(2), 16)
        : Number.parseInt(normalized.slice(1), 10);
      return Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : match;
    }

    return namedEntities[normalized] ?? match;
  });
}

function plainText(value: string): string {
  return decodeHtmlEntities(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function parseWordPressArticle(value: unknown): CatalogItem | null {
  if (!isRecord(value) || typeof value.id !== 'number' || typeof value.link !== 'string') {
    return null;
  }

  const title = isRecord(value.title) ? value.title.rendered : null;
  const excerpt = isRecord(value.excerpt) ? value.excerpt.rendered : null;
  const content = isRecord(value.content) ? value.content.rendered : null;
  if (typeof title !== 'string') return null;

  const embedded = isRecord(value._embedded) ? value._embedded : null;
  const media = embedded && Array.isArray(embedded['wp:featuredmedia'])
    ? embedded['wp:featuredmedia'][0]
    : null;
  const featuredImage = isRecord(media) ? media.source_url : null;
  const contentImage =
    typeof content === 'string'
      ? content.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1]
      : undefined;
  const excerptText =
    typeof excerpt === 'string' && excerpt.trim()
      ? plainText(excerpt)
      : typeof content === 'string'
        ? plainText(content)
        : '';

  return {
    id: `post:${value.id}`,
    title: plainText(title),
    href: siteAsset(value.link, siteUrl),
    image: siteAsset(featuredImage ?? contentImage, heroImage),
    category: 'article',
    excerpt: excerptText || undefined,
    updatedAt: typeof value.modified === 'string' ? value.modified : undefined,
    publishedAt: typeof value.date === 'string' ? value.date : undefined,
  };
}

async function fetchWordPressArticles(): Promise<CatalogItem[]> {
  const perPage = 100;
  const articles: CatalogItem[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const response = await fetch(
      `${wordpressPostsEndpoint}?per_page=${perPage}&page=${page}&_embed&_=${Date.now()}`,
      { headers: { Accept: 'application/json' } },
    );
    if (!response.ok) {
      throw new Error(`WordPress posts API returned ${response.status}`);
    }

    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error('WordPress posts API returned an invalid response');
    }

    const pageArticles = payload
      .map(parseWordPressArticle)
      .filter((item): item is CatalogItem => item !== null);
    if (pageArticles.length !== payload.length) {
      throw new Error('WordPress posts API contains invalid articles');
    }
    articles.push(...pageArticles);

    const totalPagesHeader = response.headers.get('X-WP-TotalPages');
    if (totalPagesHeader !== null) {
      const parsedTotalPages = Number(totalPagesHeader);
      if (!Number.isInteger(parsedTotalPages) || parsedTotalPages < 0) {
        throw new Error('WordPress posts API returned an invalid page count');
      }
      totalPages = parsedTotalPages;
    } else {
      totalPages = payload.length === perPage ? page + 1 : page;
    }

    page += 1;
  }

  return articles;
}

export async function fetchLiveCatalog(): Promise<LiveCatalog> {
  let items: CatalogItem[] = [];
  let locations: SiteLocation[] = [];
  let updatedAt: string | null = null;
  let catalogSyncError: string | null = null;

  try {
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

    const catalogItems = payload.items
      .map(parseItem)
      .filter((item): item is CatalogItem => item !== null);
    if (catalogItems.length !== payload.items.length) {
      throw new Error('WordPress catalog API contains invalid items');
    }

    items = catalogItems;
    locations = Array.isArray(payload.locations)
      ? payload.locations
          .map(parseLocation)
          .filter((location): location is SiteLocation => location !== null)
      : [];
    updatedAt = typeof payload.updatedAt === 'string' ? payload.updatedAt : null;
  } catch (error) {
    catalogSyncError =
      error instanceof Error ? error.message : 'WordPress catalog API failed';
  }

  let articleSyncError: string | null = null;

  if (!items.some((item) => item.category === 'article')) {
    try {
      items.push(...await fetchWordPressArticles());
    } catch (error) {
      articleSyncError =
        error instanceof Error ? error.message : 'WordPress posts API failed';
    }
  }

  return {
    items,
    locations,
    updatedAt,
    catalogSyncError,
    articleSyncError,
  };
}
