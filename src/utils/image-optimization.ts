import { STOCK_IMAGE_KEYS, STOCK_IMAGE_WIDTHS } from './stock-images';

// Stock photos are served from our own domain (public/images/stock) as small
// WebP files instead of hot-linking Unsplash/Pexels: no extra connection on
// mobile, and each device downloads only the size it needs.
function stockKey(url: string): string | null {
  const unsplash = url.match(/images\.unsplash\.com\/(photo-[^?/]+)/);
  if (unsplash) return unsplash[1];
  const pexels = url.match(/images\.pexels\.com\/photos\/(\d+)\//);
  if (pexels) return `pexels-${pexels[1]}`;
  return null;
}

/** Local WebP for a known stock photo at (at least) `width` px, else null. */
export function localStockUrl(url: string, width: number = 800): string | null {
  if (!url) return null;
  const key = stockKey(url);
  if (!key || !STOCK_IMAGE_KEYS.has(key)) return null;
  const w = STOCK_IMAGE_WIDTHS.find((x) => x >= width) ?? STOCK_IMAGE_WIDTHS[STOCK_IMAGE_WIDTHS.length - 1];
  return `/images/stock/${key}-${w}.webp`;
}

// Our own large images that also have smaller pre-built sizes.
const LOCAL_VARIANTS: Record<string, Array<[number, string]>> = {
  '/images/content-creation-hero.webp': [
    [800, '/images/content-creation-hero-800.webp'],
    [1280, '/images/content-creation-hero-1280.webp'],
  ],
};

export function getOptimizedImageUrl(url: string, width: number = 800, quality: number = 80) {
  if (!url) return '';

  const variants = LOCAL_VARIANTS[url];
  if (variants) return (variants.find(([w]) => w >= width) ?? variants[variants.length - 1])[1];

  const local = localStockUrl(url, width);
  if (local) return local;

  // Fallbacks for stock photos that are not self-hosted yet.
  if (url.includes('images.unsplash.com')) {
    const baseUrl = url.split('?')[0];
    return `${baseUrl}?q=${quality}&w=${width}&auto=format&fit=crop&format=webp`;
  }

  if (url.includes('images.pexels.com')) {
    const baseUrl = url.split('?')[0];
    return `${baseUrl}?auto=compress&cs=tinysrgb&w=${width}&format=webp`;
  }

  return url;
}

export function getImageSrcSet(url: string, widths: number[] = [480, 800, 1200, 1600]) {
  if (url && LOCAL_VARIANTS[url]) {
    return LOCAL_VARIANTS[url].map(([w, src]) => `${src} ${w}w`).join(', ');
  }
  if (!url || (!url.includes('unsplash.com') && !url.includes('pexels.com'))) return undefined;

  if (localStockUrl(url)) {
    const key = stockKey(url)!;
    return STOCK_IMAGE_WIDTHS.map((w) => `/images/stock/${key}-${w}.webp ${w}w`).join(', ');
  }

  return widths
    .map(w => `${getOptimizedImageUrl(url, w)} ${w}w`)
    .join(', ');
}
