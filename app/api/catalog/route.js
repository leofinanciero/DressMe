import {shops,normalize} from '../../../lib/shops.mjs';
import saved from '../../../lib/shopSnapshot.json';

async function loadStore(shop,index) {
  const [,host,queries=['?limit=100']] = shop;
  const pages = await Promise.allSettled(queries.map(async query => {
    const response = await fetch('https://'+host+'/products.json'+query,{
      next:{revalidate:60}, signal:AbortSignal.timeout(6000),
    });
    if (!response.ok) throw new Error();
    return normalize((await response.json()).products,shop);
  }));
  const liveItems = pages.flatMap(page=>page.status==='fulfilled'?page.value:[]);
  const fallback = pages.some(page=>page.status==='rejected') ? saved[index] || [] : [];
  const items = new Map(fallback.map(item=>[item.id,{...item,cached:true}]));
  liveItems.forEach(item=>items.set(item.id,item));
  return {items:[...items.values()],live:pages.some(page=>page.status==='fulfilled')};
}

import { demoCatalog } from '../../../lib/catalog.js';

async function affiliate(request) {
  const country = new URL(request.url).searchParams.get('country') || 'MX';
  if (!/^[A-Z]{2}$/.test(country)) return [];
  // Pega FASHION_API_KEY en .env.local. El token nunca se expone al cliente.
  const {FASHION_API_URL, FASHION_API_KEY} = process.env;
  if (!FASHION_API_URL) return [];
  try {
    const url = new URL(FASHION_API_URL);
    url.searchParams.set('country',country);
    const response = await fetch(url, {
      headers:FASHION_API_KEY ? {Authorization:'Bearer ' + FASHION_API_KEY} : {},
      cache:'no-store', signal:AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Catálogo no disponible');
    const data = await response.json();
    if (!Array.isArray(data.items)) throw new Error('Catálogo inválido');
    const items = data.items.filter(item => item && typeof item.id === 'string'
      && typeof item.name === 'string' && typeof item.brand === 'string'
      && Array.isArray(item.sizes) && Number.isFinite(item.price) && /^[A-Z]{3}$/.test(item.currency)
      && /^https:\/\//.test(item.url) && /^https:\/\//.test(item.image));
    return items;
  } catch {
    return [];
  }
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  if (!/^[A-Z]{2}$/.test(params.get('country') || 'MX')) return Response.json({}, {status:400});
  const [extra,stores] = await Promise.all([affiliate(request),Promise.all(shops.map(loadStore))]);
  const items = [...demoCatalog,...extra,...stores.flatMap(store=>store.items)];
  return Response.json({items,source:'mixed',stores:stores.map((store,i)=>({brand:shops[i][0],live:store.live}))},
    {headers:{'Cache-Control':'no-store'}});
}
