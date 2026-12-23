const domains = {
  ZARA:'zara.com',
  'H&M':'hm.com',
  MANGO:'mango.com',
  UNIQLO:'uniqlo.com',
  NIKE:'nike.com',
};
export const targetBrands = Object.keys(domains);

function officialProduct(link, brand, country) {
  const url = URL.canParse(link) ? new URL(link) : null;
  const host = domains[brand];
  if (!url || !host || url.protocol !== 'https:' || url.username || url.password ||
      !(url.hostname===host || url.hostname.endsWith('.'+host))) return null;
  const productPath = {
    ZARA:/-p\d+\.html$/i, 'H&M':/\/productpage\.\d+\.html$/i, MANGO:/\/p\//i,
    UNIQLO:/\/products\/E\d+/i, NIKE:/\/t\//i,
  };
  if (!productPath[brand].test(url.pathname)) return null;
  const market = url.pathname.match(/^\/([a-z]{2})(?:[_/]|$)/i)?.[1];
  const hmMarket = url.pathname.match(/^\/[a-z]{2}_([a-z]{2})\//i)?.[1];
  const storefront = hmMarket || market || (brand==='NIKE'?'us':null);
  if (storefront && storefront.toUpperCase()!==country && !(storefront==='uk' && country==='GB')) return null;
  return url;
}

function merchantProduct(link, country) {
  const url = URL.canParse(link) ? new URL(link) : null;
  if (!url || url.protocol!=='https:' || url.username || url.password ||
      !url.hostname.includes('.') || /(?:^|\.)(?:google\.[a-z.]+|googleadservices\.com|serpapi\.com|gstatic\.com|bit\.ly|goo\.gl)$/.test(url.hostname) ||
      /(?:^|\/)(?:search|collections|category|categories|redirect|click|cart|checkout|aclk|goto)(?:\/|$)/i.test(url.pathname) ||
      url.pathname==='/') return null;
  const knownBrand=targetBrands.find(name=>url.hostname===domains[name] || url.hostname.endsWith('.'+domains[name]));
  if (knownBrand) return officialProduct(link,knownBrand,country);
  return url;
}

function makeItem(brand,country,{name,link,image,price,currency,color,discount,merchant,shopping}) {
  const url=brand?officialProduct(link,brand,country):merchantProduct(link,country);
  if (!url || !name || !/^https:\/\//i.test(image) || !Number.isFinite(price) || price<=0) return null;
  const words=name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const types = [
    [/tenis|shoe|sneaker|sandalia|sandals|calzado|botas|cleats|footwear|zapatillas/,'Calzado','shoes'],
    [/vestido|dress\b/,'Vestidos','dress'],
    [/pants|pantal|leggings?|shorts?|jeans?|jogger|falda|skirt/,'Pantalones y Jeans','bottom'],
    [/chaqueta|sudadera|chamarra|abrigo|hoodie|coat|jacket|blazer|sweatshirt/,'Abrigos y Chamarras','top'],
    [/gorra|sombrero|\bcap\b|\bhat\b/,'Accesorios','hat'],
    [/mochila|bolsa|backpack|\bbag\b/,'Accesorios','bag'],
    [/camisa\b|blusa|blouse|button.down|oxford/,'Camisas y Blusas','top'],
  ];
  const [,category,placement]=types.find(([pattern])=>pattern.test(words)) || [null,'Playeras','top'];
  const gender=/\b(unisex|nino|nina|kids|boys|girls|junior)\b/.test(words)?'Unisex':
    /\b(mujer|women|womens|woman)\b/.test(words)?'Mujer':/\b(hombre|men|mens|man)\b/.test(words)?'Hombre':'Unisex';
  for (const param of [...url.searchParams.keys()]) {
    if (/^(utm_|srsltid$|gclid$|fbclid$)/i.test(param)) url.searchParams.delete(param);
  }
  url.hash='';
  const label=brand || targetBrands.find(name=>url.hostname===domains[name] || url.hostname.endsWith('.'+domains[name])) || merchant || url.hostname;
  return {
    id:[country,url.hostname,url.pathname.toLowerCase(),brand?null:url.search].filter(Boolean).join(':'),
    brand:label,name,image,url:url.href,price,currency,merchant,shopping,
    category,placement,gender,color, sizes:[], previousPrice:discount>price?discount:undefined,
    liveSearch:true,
  };
}

export async function searchNike(country,query,signal) {
  if (!['MX','US'].includes(country)) return {items:[],state:'market'};
  const url=new URL(country==='MX'?'/mx/w':'/w','https://www.nike.com');
  url.searchParams.set('q',query || (country==='MX'?'ropa':'clothing'));
  try {
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(7500)])});
    if (!response.ok) throw new Error();
    const html=await response.text();
    const data=JSON.parse(html.match(/<script[^>]*\bid="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1]);
    const groups=data.props.pageProps.initialState.Wall.productGroupings;
    if (!Array.isArray(groups)) throw new Error();
    const items=groups.flatMap(group=>group.products?.slice(0,1) || []).map(product=>{
      const currency=country==='MX'?'MXN':'USD';
      if (product.prices?.currency!==currency) return null;
      return makeItem('NIKE',country,{
        name:[product.copy?.title,product.copy?.subTitle].filter(Boolean).join(' · '),
        image:product.colorwayImages?.squarishURL, link:product.pdpUrl?.url,
        price:product.prices.currentPrice,currency,color:product.displayColors?.colorDescription,
        discount:product.prices.initialPrice,
      });
    }).filter(Boolean);
    return {items,state:'live'};
  } catch {
    return {items:[],state:'unavailable'};
  }
}

export async function searchShopping(country,language,query,brand,signal) {
  const key=process.env.SERPAPI_API_KEY;
  if (!key) return {items:[],state:'unconfigured'};
  if (!query) return {items:[],state:'idle'};
  const currencies={MX:'MXN',US:'USD',ES:'EUR',GB:'GBP',FR:'EUR',DE:'EUR',IT:'EUR',JP:'JPY',CA:'CAD'};
  const currency=currencies[country];
  if (!currency) return {items:[],state:'market'};
  const budget=AbortSignal.any([signal,AbortSignal.timeout(14000)]);
  async function request(params) {
    const url=new URL('https://serpapi.com/search.json');
    url.search=new URLSearchParams({api_key:key,gl:country.toLowerCase(),hl:language,no_cache:'true',...params});
    const response=await fetch(url,{cache:'no-store',signal:budget});
    if (!response.ok) throw new Error();
    const data=await response.json();
    if (data.error && !data.error.startsWith("Google hasn't returned any results")) throw new Error();
    return data;
  }
  try {
    const searchQuery=brand?brand+' '+query:query;
    const data=await request({engine:'google_shopping',q:searchQuery,safe:'active'});
    const results=[...(data.shopping_results || []),...(data.inline_shopping_results || [])];
    const direct=[];
    const pending=new Map();
    for (const result of results) {
      const product={
        name:result.title,image:result.thumbnail,price:result.extracted_price,
        currency,merchant:result.source,shopping:true,
      };
      const item=[result.link,result.product_link].map(link=>makeItem(brand,country,{...product,link})).find(Boolean);
      if (item) direct.push(item);
      if (result.immersive_product_page_token && !pending.has(result.immersive_product_page_token)) {
        pending.set(result.immersive_product_page_token,{product,directItem:item});
      }
    }
    // Resolving a merchant offer uses an additional SerpApi request.
    const offers=await Promise.allSettled([...pending].slice(0,brand?5:10).map(async ([token,{product,directItem}])=>{
      const detail=await request({engine:'google_immersive_product',page_token:token});
      const storeItems=(detail.product_results?.stores || []).filter(offer=>
        !(offer.details_and_offers || []).some(line=>/out of stock|agotado|no disponible/i.test(line))
      );
      if (brand && !directItem && !storeItems.some(offer=>officialProduct(offer.link,brand,country))) return null;
      const candidates=storeItems.map(offer=>makeItem('',country,{
        ...product,name:offer.title || product.name,link:offer.link,price:offer.extracted_price,merchant:offer.name,
      })).filter(Boolean);
      const uniqueOffers=new Map();
      for (const item of candidates.sort((a,b)=>a.price-b.price)) {
        if (!uniqueOffers.has(item.id)) uniqueOffers.set(item.id,item);
      }
      const ranked=[...uniqueOffers.values()];
      if (!ranked.length) return null;
      const cheapest=ranked[0];
      return {
        ...cheapest,brand:brand || cheapest.brand,id:directItem?.id || cheapest.id,name:product.name,
        offers:ranked.map(({id,url,merchant,brand,price,currency})=>({id,url,merchant:merchant || brand,price,currency})),
      };
    }));
    const compared=offers.flatMap(offer=>offer.status==='fulfilled' && offer.value?[offer.value]:[]);
    const comparedIds=new Set(compared.flatMap(item=>[item.id,...item.offers.map(offer=>offer.id)]));
    const items=[...compared,...direct.filter(item=>!comparedIds.has(item.id))];
    return {items,state:!direct.length && offers.length && offers.every(offer=>offer.status==='rejected')?'unavailable':'live'};
  } catch {
    return {items:[],state:'unavailable'};
  }
}
