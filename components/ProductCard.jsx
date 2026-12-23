import { ArrowUpRight, Check, Heart, Sparkles, TrendingDown } from 'lucide-react';
import { convertedPrice, formatPrice, storeUrl } from '../lib/fashionApiService';

export default function ProductCard({t,item,country,currency,viewed,saved,open,toggle,tryOn,mark,closet}) {
  const price = formatPrice(convertedPrice(item.price,item.currency,currency),currency);
  return <article className={'product-card' + (viewed ? ' seen' : '')}>
    <div className="product-media">
      <button className="product-image" onClick={()=>open(item)} aria-label={t('Ver ') + item.name}><img src={item.image} alt={item.name} loading="lazy"/></button>
      <div className="product-badges">
        {viewed && <span className="viewed"><Check size={13}/> {t("Vista")}</span>}
        {closet && item.previousPrice > item.price && <span className="viewed"><TrendingDown size={13}/> {item.demo ? t('Rebaja simulada') : t('Rebaja')}</span>}
      </div>
      <button className="heart" aria-label={saved ? t('Quitar ') + item.name + t(' del clóset') : t('Guardar ') + item.name} aria-pressed={saved} onClick={()=>{mark(item);toggle(item);}}><Heart size={18} fill={saved ? 'currentColor' : 'none'}/></button>
    </div>
    <div className="product-info">
      <div className="brand">{item.brand}{item.demo?t(' · Muestra'):item.cached?t(' · Copia local'):item.shopping?' · Google Shopping':item.liveSearch?t(' · Precio de tienda'):''}</div>
      {item.merchant&&item.merchant!==item.brand&&<span className="small muted">{item.merchant}</span>}
      <button className="product-name" onClick={()=>open(item)}>{item.name}</button>
      <div className="price-row"><strong>{price}</strong> <span>{currency}</span></div>
      {item.offers?.length>1&&<button className="text-link" onClick={()=>open(item)}>{t('Comparar {count} ofertas',{count:item.offers.length})}</button>}
      <div className="product-actions">
        <button className="secondary" onClick={()=>tryOn(item)}><Sparkles size={15}/> {t("Probar")}</button>
        <a className="store-link" href={storeUrl(item,country)} target="_blank" rel="noreferrer" aria-label={item.shopping?t('Ver oferta en {store}',{store:item.merchant||item.brand}):t('Abrir ') + item.brand} onClick={()=>mark(item)}><ArrowUpRight size={19}/></a>
      </div>
    </div>
  </article>;
}
