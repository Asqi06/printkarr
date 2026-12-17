import { describe, expect, it } from 'vitest';
import {
  CATEGORIES,
  CATALOG_PRODUCTS,
  getCartSuggestions,
  getProductBySlug,
  getProducts,
  getUnitPriceForQty,
  searchCatalog,
} from './index';

describe('Phase 1 Ready Prints Catalog', () => {
  it('defines exactly 8 home category tiles', () => {
    expect(CATEGORIES).toHaveLength(8);
  });

  it('applies multi-copy tier discounts on Aarti Sangrah at 11, 21, and 51 copies', () => {
    const aarti = getProductBySlug('aarti-sangrah-large-print')!;
    expect(aarti).toBeDefined();
    expect(getUnitPriceForQty(aarti, 1)).toBe(79);
    expect(getUnitPriceForQty(aarti, 11)).toBe(69);
    expect(getUnitPriceForQty(aarti, 21)).toBe(62);
    expect(getUnitPriceForQty(aarti, 51)).toBe(55);
  });

  it('filters by category, language, and sort order', () => {
    const guPooja = getProducts({ category: 'pooja', language: 'Gujarati', sort: 'price_asc' });
    expect(guPooja.length).toBeGreaterThanOrEqual(2);
    expect(guPooja[0].price).toBeLessThanOrEqual(guPooja[1].price);
  });

  it('searches across Hindi/Hinglish/English keywords and caps cart suggestions at 6', () => {
    expect(searchCatalog('aarti').length).toBeGreaterThan(0);
    expect(searchCatalog('graph').length).toBeGreaterThan(0);
    expect(getCartSuggestions(['addon-clear-folder'], 6).length).toBeLessThanOrEqual(6);
    expect(getCartSuggestions(['addon-clear-folder'], 6).some((p) => p.id === 'addon-clear-folder')).toBe(false);
    expect(CATALOG_PRODUCTS.every((p) => p.previewPages.length === 3)).toBe(true);
  });
});
