import { demoCatalog } from './catalog.js';
import currencyData from './currencyData.json';

export const countries = currencyData.countries;

// Referencia offline para el modo de muestra. El proveedor puede devolver precios locales.
const {byCountry, rates} = currencyData;
export const exchangeRateDate = new Date(currencyData.asOf).toISOString().slice(0,10);
export function currencyFor(country) {
  return byCountry[country] || 'USD';
}
export function convertedPrice(price, from, to) {
  return price / (rates[from] || 1) * (rates[to] || 1);
}
export function formatPrice(price, currency) {
  return new Intl.NumberFormat('es-MX',{
    style:'currency', currency, currencyDisplay:'narrowSymbol', minimumFractionDigits:0,
  }).format(price);
}

export function storeUrl(item, country) {
  if (item.url) return item.url;
  if (item.demo && item.reference && (country === 'MX' || item.brand === 'ASOS' || (country === 'US' && item.brand === 'UNIQLO'))) return item.reference;
  const q = encodeURIComponent(item.query);
  const market = country.toLowerCase();
  const local = ({MX:'es_mx',US:'en_us',ES:'es_es',GB:'en_gb',JP:'ja_jp',FR:'fr_fr',CA:'en_ca',DE:'de_de',IT:'it_it'})[country] || 'en_us';
  const globalMarket = ['MX','US','ES','GB','JP','FR','CA','DE','IT'].includes(country) ? market : 'us';
  const language = local.split('_')[0];
  const links = {
    ZARA: `https://www.zara.com/${globalMarket}/${language}/search?searchTerm=${q}`,
    MANGO: `https://shop.mango.com/${globalMarket}/${language}/search?q=${q}`,
    UNIQLO: `https://www.uniqlo.com/${country === 'JP' ? 'jp/ja' : country === 'GB' ? 'uk/en' : 'us/en'}/search?q=${q}`,
    'MASSIMO DUTTI': `https://www.massimodutti.com/${globalMarket}/search?searchTerm=${q}`,
    'H&M': `https://www2.hm.com/${local}/search-results.html?q=${q}`,
    ASOS: `https://www.asos.com/search/?q=${q}`,
    NIKE: `https://www.nike.com/${country === 'US' ? '' : globalMarket + '/'}w?q=${q}`,
    FARFETCH: `https://www.farfetch.com/${globalMarket}/shopping/search/items.aspx?q=${q}`,
    'PULL&BEAR': `https://www.pullandbear.com/${globalMarket}/search?searchTerm=${q}`,
  };
  return links[item.brand];
}
export const fashionApiService = {
  initialCatalog: demoCatalog,
  async getCatalog(country, signal) {
    const response = await fetch('/api/catalog?country=' + encodeURIComponent(country), {signal});
    if (!response.ok) throw new Error('No se pudo actualizar el catálogo.');
    return response.json();
  },
};
