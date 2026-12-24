'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Clock3, Compass, Flame, Globe2, Heart, History, Menu, Moon, Scale, ScanLine, Search, SlidersHorizontal, Sparkles, Sun, X } from 'lucide-react';
import { translator } from '../lib/translations';
import ProductCard from '../components/ProductCard';
import Discover from '../components/Discover';
import TryOn from '../components/TryOn';
import { localDay, useWardrobe } from '../components/useWardrobe';
import { categories } from '../lib/catalog';
import { countries, currencyFor, convertedPrice, exchangeRateDate, fashionApiService, formatPrice, storeUrl } from '../lib/fashionApiService';

const tabs = [['explore','Explorar',Compass],['discover','Descubre',Sparkles],['studio','Probador',ScanLine],['closet','Mi clóset',Heart]];
const genderFilters = ['Todos','Mujer','Hombre','Unisex'];
const flags = {MX:'🇲🇽',US:'🇺🇸',ES:'🇪🇸',GB:'🇬🇧',JP:'🇯🇵',FR:'🇫🇷'};
const palettes = [
  {name:'Marfil y espresso', points:0, colors:['#eee6da','#d3bbaa','#8e6955','#392820']},
  {name:'Oliva urbano', points:15, colors:['#e2daca','#a9a78c','#737553','#35392e']},
  {name:'Noche ciruela', points:35, colors:['#f0e2eb','#c69db9','#804d73','#371d34']},
];

function Clock({visits,t,language}) {
  const locale = language === 'en' ? 'en-US' : 'es-MX';
  const [now,setNow] = useState(null);
  useEffect(()=>{
    const update = ()=>setNow(new Date());
    update(); const timer=setInterval(update,1000);
    return ()=>clearInterval(timer);
  },[]);
  return <div className="live-strip"><span><Clock3 size={13}/><time dateTime={now?.toISOString()}>{now ? now.toLocaleDateString(locale,{day:"2-digit",month:"short",year:"numeric"}) + ' · ' + now.toLocaleTimeString(locale,{hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}) : t('Hora local')}</time></span><span className="visits"><span className="live-dot"/> {visits} {visits===1?t('visita'):t('visitas')}</span></div>;
}

function Header({tab,navigate,state,patch,t}) {
  const [preferences,setPreferences] = useState(false);
  const regionNames = useMemo(()=>new Intl.DisplayNames([state.language],{type:'region'}),[state.language]);
  return <header className="site-header">
    <div className="header-inner frame">
      <button className="wordmark" onClick={()=>navigate('explore')} aria-label={t("DressMe, inicio")}>Dress<span>Me</span><i>.</i></button>
      <nav className="desktop-tabs" aria-label={t("Menú principal")}>{tabs.map(([id,label,Icon])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>navigate(id)}><Icon size={16}/>{t(label)}</button>)}</nav>
      <div className="header-controls">
        <button className="icon-button language-toggle" aria-label={state.language==='en'?'Cambiar a español':'Switch to English'} onClick={()=>patch({language:state.language==='en'?'es':'en'})}>
          <Globe2 size={16}/><span>{state.language==='en'?'EN':'ES'}</span>
        </button>
        <label className="market" title={t("País y moneda")}><span aria-hidden="true">{flags[state.country] || <Globe2 size={16}/>}</span><b>{currencyFor(state.country)}</b><ChevronDown size={13}/><select aria-label={t("País y moneda")} value={state.country} onChange={event=>patch({country:event.target.value})}>{countries.map(([code,name])=><option key={code} value={code}>{state.language==='en' ? regionNames.of(code) : name} · {currencyFor(code)}</option>)}</select></label>
        <span className="control-divider"/>
        <button className="icon-button theme" aria-label={state.theme==='light'?t('Activar modo oscuro'):t('Activar modo claro')} onClick={()=>patch({theme:state.theme==='light'?'dark':'light'})}>{state.theme==='light'?<Moon size={19}/>:<Sun size={19}/>}</button>
        <button className="icon-button preferences-toggle" aria-label={t("Ajustes de lectura")} aria-expanded={preferences} onClick={()=>setPreferences(!preferences)}><Menu size={20}/></button>
        <div className={'type-controls' + (preferences?' expanded':'')}>
          <label className="font-select" title={t("Tipografía")}><span>Aa</span><ChevronDown size={12}/><select aria-label={t("Tipografía")} value={state.font} onChange={event=>patch({font:event.target.value})}><option value="serif">{t("Serif editorial")}</option><option value="sans">{t("Sans moderna")}</option><option value="mono">{t("Monoespaciada")}</option></select></label>
          <button className="font-size" aria-label={t("Reducir tamaño de texto")} disabled={state.scale<=85} onClick={()=>patch({scale:Math.max(85,state.scale-10)})}>A−</button>
          <button className="font-size" aria-label={t("Aumentar tamaño de texto")} disabled={state.scale>=145} onClick={()=>patch({scale:Math.min(145,state.scale+10)})}>A+</button>
        </div>
      </div>
    </div>
    <div className="frame header-status"><Clock visits={state.visits} t={t} language={state.language}/></div>
  </header>;
}

function Details({item,close,currency,country,add,saved,toggle,mark,compare,comparing,t}) {
  const dialog=useRef(null);
  useEffect(()=>{
    const modal=dialog.current;
    modal.showModal();
    return ()=>modal.close();
  },[]);
  return <dialog ref={dialog} className="detail-dialog" aria-labelledby="product-detail-title" onCancel={close} onClick={event=>{ if(event.target===event.currentTarget) close(); }}>
    <div className="detail-content">
      <button className="icon-button close-dialog" aria-label={t("Cerrar detalle")} onClick={close}><X size={23}/></button>
      <img src={item.image} alt={item.name}/>
      <div className="detail-copy"><div className="brand">{item.brand}</div><h2 id="product-detail-title">{item.name}</h2><p className="muted">{t(item.category)} · {t(item.gender)}{item.color && ' · '+item.color}</p>
        <p className="detail-price">{formatPrice(convertedPrice(item.price,item.currency,currency),currency)} {currency}</p>
        {!!item.sizes.length && <><div className="small">{item.demo?t('Tallas de referencia'):t('Tallas disponibles')}</div><div className="sizes">{item.sizes.map(size=><span key={size}>{size}</span>)}</div></>}
        <div className="inline-actions"><button className="primary" onClick={()=>{add(item);close();}}><Sparkles size={17}/> {t("Probar prenda")}</button><button className="secondary" aria-pressed={saved} onClick={()=>toggle(item)}><Heart size={17} fill={saved?'currentColor':'none'}/> {saved?t('Guardada'):t('Guardar')}</button></div>
        <div className="inline-actions">
          <a className="text-link" target="_blank" rel="noreferrer" href={storeUrl(item,country)} onClick={()=>mark(item)}>{item.demo?t('Ver referencia en la tienda'):t('Ir a la tienda')} <ArrowUpRight size={16}/></a>
          <button className="secondary" aria-pressed={comparing} onClick={()=>compare(item)}><Scale size={16}/> {comparing?t('Quitar de comparación'):t('Comparar precio')}</button>
        </div>
        {item.offers?.length>1&&<section className="same-item-offers" aria-label={t('Ofertas de esta prenda')}>
          <h3>{t('Ofertas de esta prenda')}</h3>
          <p className="muted small">{t('Ordenadas por precio de la prenda. Envío e impuestos pueden variar.')}</p>
          <ol>{item.offers.map((offer,index)=><li key={offer.id}>
            <div><strong>{offer.merchant}</strong>{index===0&&<small> · {t('Más barata')}</small>}</div>
            <a className="text-link" href={offer.url} target="_blank" rel="noreferrer" onClick={()=>mark(item)}>
              {formatPrice(offer.price,offer.currency)} {offer.currency}<ArrowUpRight size={15}/>
              <span className="sr-only"> {t('Ver oferta en {store}',{store:offer.merchant})}</span>
            </a>
          </li>)}</ol>
        </section>}
        {item.demo && <p className="muted small">{t("Imagen, precio y tallas de muestra. Consulta el producto y su disponibilidad en la tienda.")}</p>}
      </div>
    </div>
  </dialog>;
}

export default function Home() {
  const {state,patch,mark,favorite,award,storageError} = useWardrobe();
  const t = translator(state.language);
  useEffect(()=>{document.documentElement.lang = state.language;},[state.language]);
  const [tab,setTab] = useState('explore');
  const [closetView,setClosetView] = useState('favorites');
  const [baseItems,setItems] = useState(fashionApiService.initialCatalog);
  const [brandResults,setBrandResults] = useState({items:[],nike:'idle',shopping:'idle'});
  const [pageSize,setPageSize] = useState(50);
  const [page,setPage] = useState(1);
  const [lookup,setLookup] = useState({query:'',brand:'',attempt:0});
  const [looking,setLooking] = useState(false);
  const items=useMemo(()=>[...brandResults.items,...baseItems],[brandResults,baseItems]);
  const [stores,setStores] = useState([]);
  const [refresh,setRefresh] = useState(0);
  const [gender,setGender] = useState('Todos');
  const [category,setCategory] = useState('');
  const [brand,setBrand] = useState('');
  const [search,setSearch] = useState('');
  const [sort,setSort] = useState('featured');
  const [detail,setDetail] = useState(null);
  const [comparison,setComparison] = useState([]);
  const [compareOpen,setCompareOpen] = useState(false);
  const [notice,setNotice] = useState('');
  const [weather,setWeather] = useState({state:'idle'});
  const [lookOpen,setLookOpen] = useState(false);
  const [aiIds,setAiIds] = useState([]);
  const catalog=useRef(null);
  const currency=currencyFor(state.country);

  useEffect(()=>{
    const change=()=>{const fragment=location.hash.slice(1);setTab(tabs.some(([id])=>id===fragment)?fragment:'explore');};
    change();
    window.addEventListener('hashchange',change);
    return ()=>window.removeEventListener('hashchange',change);
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    setStores([]);
    fashionApiService.getCatalog(state.country,controller.signal)
      .then(data=>{setItems(data.items);setStores(data.stores);})
      .catch(()=>{if(!controller.signal.aborted){setItems(fashionApiService.initialCatalog);setStores(['Sin conexión']);}});
    return ()=>controller.abort();
  },[state.country,refresh]);
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URLSearchParams({country:state.country,language:state.language,q:lookup.query,brand:lookup.brand});
    setLooking(true);
    setBrandResults({items:[],nike:'idle',shopping:'idle'});
    fetch('/api/brands?'+params,{signal:controller.signal})
      .then(response=>{
        if(!response.ok) throw new Error();
        return response.json();
      })
      .then(data=>{if(!controller.signal.aborted) setBrandResults({...data,query:lookup.query});})
      .catch(()=>{if(!controller.signal.aborted) setBrandResults({items:[],nike:'unavailable',shopping:'unavailable'});})
      .finally(()=>{if(!controller.signal.aborted) setLooking(false);});
    return ()=>controller.abort();
  },[state.country,state.language,lookup,refresh]);
  useEffect(()=>{if(!notice) return;const timer=setTimeout(()=>setNotice(''),3000);return ()=>clearTimeout(timer);},[notice]);

  useEffect(()=>{
    if (!lookOpen || !items.length) return;
    const controller=new AbortController();
    setAiIds([]);
    fetch('/api/look',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
      body:JSON.stringify({
        items:items.slice(0,48).map(({id,name,category,color,placement})=>({id,name,category,color,placement})),
        temperature:weather.temperature ?? null,country:state.country,day:state.entryDate,
      }),
    }).then(response=>response.json()).then(({ids})=>{
      if (!controller.signal.aborted && Array.isArray(ids)) setAiIds(ids);
    }).catch(()=>{});
    return ()=>controller.abort();
  },[lookOpen,items,weather.temperature,state.country,state.entryDate]);

  const byId=useMemo(()=>({...state.snapshots,...Object.fromEntries(items.map(item=>[item.id,item]))}),[items,state.snapshots]);
  const findItems=ids=>ids.map(id=>byId[id]).filter(Boolean);
  const outfit=findItems(state.outfit);
  const liveBrands=['ZARA','H&M','MANGO','UNIQLO','NIKE'];
  const brands=[...new Set([...liveBrands,...items.map(item=>item.brand)])].sort();
  const normalize=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const words=normalize(search.trim()).split(/\s+/);
  const filtered=items.filter(item=>(gender==='Todos'||item.gender===gender) && (!category||item.category===category)
    && (!brand||item.brand===brand) && ((item.liveSearch && brandResults.query===search.trim()) || words.every(word=>normalize([item.name,item.brand,item.category,t(item.category),item.gender,t(item.gender)].join(' ')).includes(word))));
  const localPrice=item=>convertedPrice(item.price,item.currency,currency);
  if (sort==='asc') filtered.sort((a,b)=>localPrice(a)-localPrice(b));
  if (sort==='desc') filtered.sort((a,b)=>localPrice(b)-localPrice(a));
  const pageCount=Math.max(1,Math.ceil(filtered.length/pageSize));
  const currentPage=Math.min(page,pageCount);
  const start=(currentPage-1)*pageSize;
  const visibleItems=filtered.slice(start,start+pageSize);
  useEffect(()=>setPage(1),[search,sort,category,gender,brand,pageSize,state.country,lookup]);
  function goToPage(next) {
    setPage(next);
    catalog.current?.scrollIntoView({block:'start'});
  }
  const closetItems=findItems(state[closetView]);
  const comparisonItems=findItems(comparison);
  const dayIndex=Number(localDay().split('-').at(-1));
  const dailyIds=weather.temperature>=25?['3','5','7','12']:weather.temperature<17?['2','9','10','4']:dayIndex%2?['1','3','10','7']:['9','5','7','8'];
  const dailyItems=aiIds.length ? findItems(aiIds) : findItems(dailyIds);

  function navigate(next) {
    if (next==='look') {
      setLookOpen(true);
      document.getElementById('style-panel')?.scrollIntoView({behavior:'smooth',block:'start'});
      return;
    }
    setTab(next);
    if(location.hash!=='#'+next) location.hash=next;
    window.scrollTo(0,0);
  }
  function add(item) {
    mark(item);
    if (item.gender!=='Unisex') patch({model:item.gender==='Hombre'?'male':'female'});
    if (!state.outfit.includes(item.id)) {
      if(state.outfit.length>=4) {setNotice('Tu look ya tiene cuatro prendas. Quita una para añadir otra.');navigate('studio');return;}
      const next=[...state.outfit,item.id];
      patch({outfit:next});
      if(next.length>=2) award('outfit:'+next.slice().sort().join(','),5);
    }
    navigate('studio');
  }
  function reset() {setLookup({query:'',brand:'',attempt:0});setGender('Todos');setBrand('');setCategory('');setSearch('');setSort('featured');}
  function open(item) {mark(item);setDetail(item);}
  function compare(item) {
    if (comparison.includes(item.id)) {
      setComparison(current=>current.filter(id=>id!==item.id));
      return;
    }
    if (comparison.length>=4) {setNotice('Quita una prenda del comparador para añadir otra.');return;}
    mark(item);
    setComparison(current=>[...current,item.id]);
    setCompareOpen(true);
    setDetail(null);
    if (tab!=='explore') navigate('explore');
    requestAnimationFrame(()=>document.getElementById('compare-panel')?.scrollIntoView({block:'nearest'}));
  }
  function toggle(item) {favorite(item);setNotice(state.favorites.includes(item.id)?'Prenda retirada del clóset.':'Prenda guardada en tu clóset.');}
  function weatherLookup() {
    if(!navigator.geolocation){setWeather({state:'error'});return;}
    setWeather({state:'loading'});
    navigator.geolocation.getCurrentPosition(async ({coords})=>{
      try {
        const params=new URLSearchParams({latitude:coords.latitude.toFixed(2),longitude:coords.longitude.toFixed(2),current:'temperature_2m'});
        const response=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal:AbortSignal.timeout(9000)});
        const data=await response.json();
        if (!Number.isFinite(data.current?.temperature_2m)) throw new Error();
        setWeather({state:'ready',temperature:Math.round(data.current.temperature_2m)});
      } catch {setWeather({state:'error'});}
    },()=>setWeather({state:'error'}),{timeout:8000,maximumAge:600000});
  }
  function dailyOutfit() {
    patch({outfit:dailyItems.map(item=>item.id)});
    dailyItems.forEach(mark);
    if(dailyItems.length>=2) award('outfit:'+dailyItems.map(item=>item.id).sort().join(','),5);
    navigate('studio');
  }
  const cards=(products,closet=false)=><div className="products-grid">{products.map(item=><ProductCard t={t} key={item.id} item={item} country={state.country} currency={currency} viewed={state.viewed.includes(item.id)} saved={state.favorites.includes(item.id)} open={open} toggle={toggle} tryOn={add} mark={mark} closet={closet}/>)}</div>;

  return <>
    <Header {...{tab,navigate,state,patch,t}}/>
    <main className="frame">
      {tab==='explore' && <>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-content">
            <div className="eyebrow"><span/> {t("ESTUDIO VIRTUAL DE MODA")}</div>
            <h1 id="hero-title">{t("Tu estilo,")}<br/><em>{t("a tu manera.")}</em></h1>
            <p>{t("Descubre prendas de tus marcas favoritas y pruébalas en un modelo virtual antes de comprar.")}</p>
            <div className="hero-actions"><button className="primary" onClick={()=>navigate('studio')}><Sparkles size={17}/> {t("Abrir probador")} <ArrowRight size={17}/></button><button className="hero-link" onClick={()=>catalog.current.scrollIntoView({behavior:'smooth'})}>{t("Explorar prendas")} <ArrowDown size={16}/></button></div>
          </div>
          <div className="hero-media"><img src="/images/editorial.webp" alt={t("Modelo con blazer oscuro y gafas de sol bajo un arco de concreto")} fetchPriority="high"/><button className="hero-look" onClick={()=>navigate('look')}><span className="look-icon"><Sparkles size={17}/></span><span>{t("Look del día")}</span><ArrowUpRight size={15}/></button></div>
        </section>
        <section ref={catalog} className="catalog-section" aria-labelledby="catalog-title">
          <div className="section-heading"><div><div className="eyebrow accent"><span/> {t("CURADURÍA DRESSME")}</div><h2 id="catalog-title">{t("Explora la colección")}</h2></div>
            <form className="catalog-search-form" onSubmit={event=>{
              event.preventDefault();
              if (!search.trim()) return;
              setLookup(previous=>({query:search.trim(),brand:liveBrands.includes(brand)?brand:'',attempt:previous.attempt+1}));
            }}>
              <label className="search-box"><Search size={18}/><input maxLength={100} type="search" aria-label={t("Buscar en el catálogo")} placeholder={t("Busca prendas o marcas…")} value={search} onChange={event=>setSearch(event.target.value)}/></label>
              <button className="secondary" disabled={!search.trim() || looking}>{t('Buscar en tiendas')}</button>
            </form>
          </div>
          {search.trim()&&<details className="adjust mb-4">
            <summary>{t('Buscar «{query}» en otros sitios',{query:search.trim()})}</summary>
            <div className="flex flex-wrap gap-4">
              {[...new Set(fashionApiService.initialCatalog.map(item=>item.brand))].map(brand=>
                <a className="text-link" key={brand} href={storeUrl({brand,query:search.trim()},state.country)} target="_blank" rel="noreferrer">{brand} <ArrowUpRight size={14}/></a>)}
            </div>
          </details>}
          <div className="filter-bar">
            <div className="segmented" aria-label={t("Género")}>{genderFilters.map(label=><button key={label} aria-pressed={gender===label} onClick={()=>setGender(label)}>{t(label)}</button>)}</div>
            <div className="filter-selects">
              <label className="select-control"><SlidersHorizontal size={15}/><select aria-label={t("Tipo de prenda")} value={category} onChange={event=>setCategory(event.target.value)}><option value="">{t("Tipo de prenda")}</option>{[...new Set([...categories,...items.map(item=>item.category)])].map(type=><option key={type} value={type}>{t(type)}</option>)}</select><ChevronDown size={15}/></label>
              <label className="select-control"><select aria-label={t("Marca")} value={brand} onChange={event=>setBrand(event.target.value)}><option value="">{t("Todas las marcas")}</option>{brands.map(name=><option key={name}>{name}</option>)}</select><ChevronDown size={15}/></label>
            </div>
          </div>
          <div className="results-bar"><span aria-live="polite">{stores.length?stores.map(store=>typeof store==='string'?t(store):t(store.live?'{brand} en vivo':'{brand} guardado',store)).join(' · '):t('Consultando tiendas…')}</span><button className="text-link" onClick={()=>setRefresh(n=>n+1)}>{t("Actualizar")}</button></div>
          <p className="muted small" role="status">
            {looking?t('Buscando precios en tiendas…'):[
              brandResults.nike==='live' && t('Nike · precios de tienda'),
              brandResults.nike==='unavailable' && t('Nike · consulta no disponible'),
              brandResults.nike==='market' && t('Nike directo disponible en México y EE. UU.'),
              brandResults.shopping==='unconfigured' && t('Google Shopping · falta configurar el proveedor para las otras marcas'),
              brandResults.shopping==='unavailable' && t('Google Shopping · consulta no disponible'),
              brandResults.shopping==='market' && t('Google Shopping · mercado no disponible'),
              brandResults.shopping==='live' && t('Google Shopping · precios publicados'),
            ].filter(Boolean).join(' · ')}
          </p>
          <div className="results-bar"><span>{filtered.length} {filtered.length===1?t('prenda'):t('prendas')} </span>
            <div className="result-controls">
              <label className="select-control page-size">
                <select aria-label={t('Prendas por página')} value={pageSize} onChange={event=>setPageSize(Number(event.target.value))}>
                  {[10,50,100].map(size=><option key={size} value={size}>{t('{size} por página',{size})}</option>)}
                </select><ChevronDown size={15}/>
              </label>
              {comparison.length>0&&<button className="sort compare-toggle" aria-expanded={compareOpen} onClick={()=>setCompareOpen(!compareOpen)}><Scale size={15}/> {t("Comparar")} ({comparison.length})</button>}
              <label className="sort"><select aria-label={t("Ordenar prendas")} value={sort} onChange={event=>setSort(event.target.value)}><option value="featured">{t("Relevancia")}</option><option value="asc">{t("Menor precio")}</option><option value="desc">{t("Mayor precio")}</option></select><ChevronDown size={14}/></label>
            </div>
          </div>
          {compareOpen&&comparisonItems.length>0&&<section className="panel compare-panel" id="compare-panel" aria-label={t("Comparar precios")}>
            <div className="panel-title"><Scale size={20}/><h2>{t("Comparar precios")}</h2><button className="icon-button" aria-label={t("Cerrar comparador")} onClick={()=>setCompareOpen(false)}><X size={18}/></button></div>
            {comparisonItems.length===1&&<p className="muted small">{t("Abre otra prenda y selecciona «Comparar precio» para verlas juntas.")}</p>}
            <div className="compare-items">{comparisonItems.map(item=><article key={item.id}>
              <button className="icon-button compare-remove" aria-label={t('Quitar ')+item.name+t(' de la comparación')} onClick={()=>compare(item)}><X size={16}/></button>
              <img src={item.image} alt=""/><div className="brand">{item.brand}</div><strong>{item.name}</strong>
              <span>{formatPrice(localPrice(item),currency)} {currency}</span>
              <a href={storeUrl(item,state.country)} target="_blank" rel="noreferrer" className="text-link" onClick={()=>mark(item)}>{t("Ver en tienda")} <ArrowUpRight size={15}/></a>
            </article>)}</div>
          </section>}
          {filtered.length?cards(visibleItems):<div className="empty"><Search/><h2>{t("No encontramos prendas")}</h2><button className="secondary" onClick={reset}>{t("Limpiar filtros")}</button></div>}
          {filtered.length>0&&<nav className="catalog-pagination" aria-label={t('Páginas del catálogo')}>
            <span aria-live="polite">{t('{first}–{last} de {total} prendas',{first:start+1,last:start+visibleItems.length,total:filtered.length})}</span>
            <div className="pagination-buttons">
              <button className="secondary" disabled={currentPage===1} onClick={()=>goToPage(currentPage-1)}>{t('Anterior')}</button>
              <label className="select-control">
                <select aria-label={t('Ir a la página')} value={currentPage} onChange={event=>goToPage(Number(event.target.value))}>
                  {Array.from({length:pageCount},(_,i)=><option key={i} value={i+1}>{t('Página {page} de {total}',{page:i+1,total:pageCount})}</option>)}
                </select><ChevronDown size={15}/>
              </label>
              <button className="secondary" disabled={currentPage===pageCount} onClick={()=>goToPage(currentPage+1)}>{t('Siguiente')}</button>
            </div>
          </nav>}
        </section>
        <section id="style-panel" className="style-panel">
          <div className="style-top"><div><div className="eyebrow accent"><Flame size={15}/> {t("RACHA DE ESTILO")}</div><h2>{state.streak} {state.streak===1?t('día seguido'):t('días seguidos')}</h2><p className="muted">{state.points} {t("puntos de Curador DressMe")}</p></div>
            <button className="secondary" aria-expanded={lookOpen} onClick={()=>setLookOpen(!lookOpen)}><Sparkles size={17}/> {lookOpen?t('Ocultar look'):t('Ver look del día')}</button>
          </div>
          {lookOpen&&<div className="daily-look">
            <div className="daily-top"><div><h3>{t("Look del día")}</h3>{aiIds.length>0&&<small>{t("Selección con IA")}</small>}<p className="muted">{weather.state==='ready'?t('Selección para {temperature} °C',weather):weather.state==='error'?t('Clima no disponible. Selección del catálogo.'):t('Selección del catálogo.')}</p></div><button className="secondary" disabled={weather.state==='loading'} onClick={weatherLookup}>{weather.state==='loading'?t('Consultando…'):t('Adaptar al clima local')}</button></div>
            <div className="daily-items">{dailyItems.map(item=><button key={item.id} onClick={()=>open(item)}><img src={item.image} alt=""/><span>{item.name}</span></button>)}</div>
            <button className="primary" disabled={!dailyItems.length} onClick={dailyOutfit}><ScanLine size={17}/> {t("Cargar look en el probador")}</button>
          </div>}
          <div className="palettes">{palettes.map(palette=><div className={'palette'+(state.points<palette.points?' locked':'')} key={palette.name}><div className="swatches">{palette.colors.map(color=><span key={color} style={{backgroundColor:color}}/>)}</div><strong>{t(palette.name)}</strong><small>{state.points>=palette.points?t('Desbloqueada'):palette.points+t(' puntos para desbloquear')}</small></div>)}</div>
        </section>
      </>}
      {tab==='discover' && <section className="sub-page"><div className="page-heading"><div className="eyebrow accent"><Sparkles size={15}/> {t("DESCUBRE")}</div><h1>{t("Encuentra tu próxima favorita.")}</h1></div><Discover t={t} items={items} {...{currency,open,mark}} save={item=>{if(!state.favorites.includes(item.id))toggle(item);}} tryOn={add}/></section>}
      {tab==='studio' && <section className="sub-page"><div className="page-heading"><div className="eyebrow accent"><ScanLine size={16}/> {t("ESTUDIO VIRTUAL")}</div><h1>{t("El probador")}</h1><p>{t("Elige un modelo y combina hasta cuatro prendas.")}</p></div><TryOn t={t} catalog={items} state={state} patch={patch} items={outfit} remove={id=>patch({outfit:state.outfit.filter(itemId=>itemId!==id)})} mark={mark} award={award} currency={currency} explore={()=>navigate('explore')}/></section>}
      {tab==='closet' && <section className="sub-page"><div className="page-heading"><div className="eyebrow accent"><Heart size={16}/> {t("TU SELECCIÓN")}</div><h1>{t("Mi clóset")}</h1></div><div className="segmented closet-tabs"><button aria-pressed={closetView==='favorites'} onClick={()=>setClosetView('favorites')}><Heart size={17}/> {t("Guardadas")} ({state.favorites.length})</button><button aria-pressed={closetView==='viewed'} onClick={()=>setClosetView('viewed')}><History size={17}/> {t("Vistas")} ({state.viewed.length})</button></div>{closetItems.length?cards(closetItems,closetView==='favorites'):<div className="empty"><Heart/><h2>{closetView==='favorites'?t('Tu clóset está vacío'):t('Aún no has visto prendas')}</h2><button className="secondary" onClick={()=>navigate('explore')}>{t("Explorar prendas")} <ArrowRight size={16}/></button></div>}</section>}
    </main>
    <footer className="footer frame"><span className="wordmark">Dress<span>Me</span><i>.</i></span><span>{t('Precios en {currency}. Tipos de cambio de referencia al {date}.',{currency,date:exchangeRateDate})}</span></footer>
    <nav className="mobile-tabs" aria-label={t("Menú móvil")}>{tabs.map(([id,label,Icon])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>navigate(id)}><Icon size={20}/>{t(label)}</button>)}</nav>
    {detail&&<Details t={t} item={detail} close={()=>setDetail(null)} currency={currency} country={state.country} add={add} saved={state.favorites.includes(detail.id)} toggle={toggle} mark={mark} compare={compare} comparing={comparison.includes(detail.id)}/>}
    {notice&&<div className="toast" role="status"><Check size={18}/>{t(notice)}</div>}
    {storageError&&<div className="storage-alert" role="alert">{t("El navegador limitó el guardado local de DressMe.")}</div>}
  </>;
}
