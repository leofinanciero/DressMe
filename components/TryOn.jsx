'use client';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Shuffle, Sparkles, X } from 'lucide-react';
import { convertedPrice, formatPrice, storeUrl } from '../lib/fashionApiService';

const positions = {
  bottom:[50,68,38,51], top:[50,32,49,36], dress:[50,50,39,70],
  shoes:[50,94,20,8], eyes:[50,7.5,12,3], hat:[50,4,18,9], bag:[70,49,19,17],
};
const pick = list=>list[Math.floor(Math.random()*list.length)];
const templates = {top:'3',bottom:'5',dress:'6'};

function Layer({item,model}) {
  const [x,y,w,h] = positions[item.placement];
  const width = model==='male' && item.placement==='top'?w+8:w;
  const src = item.cutout || '/images/cutout-'+templates[item.placement]+'.webp';
  const style = {left:x+'%',top:y+'%',width:width+'%',height:h+'%'};
  if (!item.cutout) {
    style.maskImage='url('+src+')';
    style.maskSize='100% 100%';
    style.objectFit='cover';
    style.transform='translate(-50%,-50%)';
  }
  const shoe = item.placement==='shoes';
  return <>
    <img className="garment-overlay" alt={item.name} src={item.cutout || item.image} style={{...style,left:shoe?'40%':style.left}}/>
    {shoe && <img alt="" className="garment-overlay" src={src} style={{...style,left:'60%',transform:'translate(-50%,-50%) scaleX(-1)'}}/>}
  </>;
}

export default function TryOn({t,catalog,state,patch,items,remove,mark,award,currency,explore}) {
  const model = state.model || 'female';
  const [split,setSplit] = useState(0);
  const [availability,setAvailability] = useState({enabled:false,savedEnabled:false});
  const [saved,setSaved] = useState(false);
  const [result,setResult] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [scale,setScale] = useState(100);
  const [offset,setOffset] = useState(0);
  const usePhoto = saved && state.photo && state.photoType==='body';
  const base = usePhoto?state.photo:'/images/'+model+'.jpg';
  const key = (usePhoto?'saved':model)+':'+items.map(i=>i.id).join(',');
  const ai = result?.key===key && result.image;
  const layers = Object.keys(positions).map(slot=>items.findLast(item=>item.placement===slot)).filter(Boolean);
  const dress = layers.find(item=>item.placement==='dress');
  const visible = layers.filter(item=>!dress || !['top','bottom'].includes(item.placement));
  const clothes = visible.filter(item=>templates[item.placement]);
  const price = value=>formatPrice(value,currency)+' '+currency;
  const amount = item=>convertedPrice(item.price,item.currency,currency);
  useEffect(()=>{
    fetch('/api/try-on').then(r=>r.json()).then(data=>setAvailability(data)).catch(()=>{});
  },[]);
  useEffect(()=>{
    setSplit(0);
    setError('');
    if (items.length) award('try:'+items.map(i=>i.id).sort().join(','),10);
  },[key]);

  function randomize() {
    const options = catalog.filter(item=>item.cutout && (item.gender==='Unisex'||item.gender===(model==='male'?'Hombre':'Mujer')));
    const slots = model==='female' && Math.random()<.25?['dress']:['top','bottom'];
    const selection = [...slots,'shoes',pick(['eyes','hat','bag'])].map(slot=>pick(options.filter(item=>item.placement===slot))).filter(Boolean);
    const ids = selection.map(item=>item.id);
    if (ids.join()===state.outfit.join()) ids.pop();
    selection.forEach(mark);
    patch({outfit:ids});
    award('outfit:'+ids.slice().sort().join(','),5);
    setResult(null);
    setSaved(false);
  }
  async function generate() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/try-on',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({model:usePhoto?'saved':model,photo:usePhoto?state.photo:undefined,
          garments:clothes.map(({image,name,placement})=>({image,name,placement}))})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.image) setResult({key,image:data.image,provider:data.provider});
      else {
        setResult(null);
        setError('FASHN no está disponible ahora. Se muestra la simulación local.');
      }
      setSplit(0);
    } catch (err) {setError(err.message);}
    finally {setBusy(false);}
  }
  return <div className="studio-grid">
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="segmented">{[['female','Mujer'],['male','Hombre']].map(([id,label])=>
          <button key={id} disabled={busy} aria-pressed={!usePhoto&&model===id} onClick={()=>{patch({model:id});setSaved(false);}}>{t(label)}</button>)}</div>
        <button className="primary" disabled={busy} onClick={randomize}><Shuffle size={16}/> Random</button>
      </div>
      <div className="photo-wrap mannequin">
        <img className="base-photo" src={base} alt={t("Modelo original")}/>
        {items.length>0 && <>
          <div className="photo-comparison" style={{clipPath:'inset(0 0 0 '+split+'%)'}}>
            {ai && <img className="base-photo" src={ai} alt={t("Resultado del probador virtual")}/>}
            <div className="absolute inset-0" style={{transform:'translateY('+offset+'%) scale('+scale/100+')'}}>
              {visible.filter(item=>!ai||!templates[item.placement]).map(item=><Layer key={item.id} item={item} model={model}/>)}
            </div>
          </div>
          <span className="compare-line" style={{left:split+'%'}}><span>↔</span></span>
          <input type="range" className="compare-range" value={split} aria-label={t("Comparar antes y después")} onChange={e=>setSplit(+e.target.value)}/>
        </>}
        {busy&&<div className="processing"><Sparkles/>{t(usePhoto?"Generando en Replicate…":"Generando con FASHN…")}</div>}
      </div>
      <div className="results-bar"><span>{ai?(result.provider==='fashn'?'FASHN VTON':'IDM-VTON'):t('Simulación local')}</span>{items.length>0&&<button onClick={()=>setSplit(split===0?50:0)}>{split===0?t('Comparar antes y después'):t('Ver look completo')}</button>}</div>
      {!ai&&items.length>0&&<details className="adjust"><summary>{t("Ajustar prendas")}</summary>
        <label>{t("Altura")}<input type="range" min="-20" max="20" value={offset} onChange={e=>setOffset(+e.target.value)}/></label>
        <label>{t("Escala")}<input type="range" min="60" max="140" value={scale} onChange={e=>setScale(+e.target.value)}/></label>
      </details>}
    </section>
    <section className="panel">
      <div className="panel-title"><Sparkles/><h2>{t("Tu combinación")}</h2><span className="count">{items.length}/4</span></div>
      {!items.length&&<p>{t("Usa Random para vestir al modelo o elige prendas del catálogo.")}</p>}
      <ul className="outfit-list">{items.map(item=><li key={item.id}>
        <img src={item.image} alt=""/><div><strong>{item.name}</strong><small>{price(amount(item))}</small>{!visible.includes(item)&&<small>{t("Oculta por otra prenda")}</small>}</div>
        <a href={storeUrl(item,state.country)} target="_blank" rel="noreferrer" aria-label={t('Ver en ')+item.brand} onClick={()=>mark(item)}><ArrowUpRight size={17}/></a>
        <button className="icon-button" disabled={busy} aria-label={t('Quitar ')+item.name} onClick={()=>remove(item.id)}><X size={17}/></button>
      </li>)}</ul>
      <button className="secondary" onClick={explore}>{t("+ Agregar prendas")}</button>
      <div className="outfit-total">{t("Total del look")}<strong>{price(items.reduce((sum,item)=>sum+amount(item),0))}</strong></div>
      {state.photo&&<div className="inline-actions">
        {state.photoType==='body'&&<button className="secondary" disabled={busy} onClick={()=>setSaved(!saved)}>{saved?t('Usar modelo'):t('Usar mi foto guardada')}</button>}
        <button className="text-link" disabled={busy} onClick={()=>{patch({photo:''});setSaved(false);}}>{t("Eliminar foto guardada")}</button>
      </div>}
      {(usePhoto?availability.savedEnabled:availability.enabled)&&<><p className="small muted">{usePhoto?t('Al generar, envías {subject} y las prendas a Replicate. Solo uso no comercial. Calzado y accesorios se simulan.',{subject:t('tu foto guardada')}):t('El personaje y las prendas seleccionadas se envían a la demo pública de FASHN. Calzado y accesorios se simulan.')}</p>
        <button className="primary try-generate" disabled={busy||!clothes.length} onClick={generate}>{t(usePhoto?"Generar con IDM-VTON":"Generar con FASHN")} ({clothes.length} {clothes.length===1?t('ejecución'):t('ejecuciones')})</button></>}
      {!ai&&clothes.some(i=>!i.cutout)&&<p className="small muted">{t("La simulación usa una silueta aproximada y la imagen de la tienda.")}</p>}
      {error&&<p role="alert">{t(error)}</p>}
    </section>
  </div>;
}
