'use client';
import { useRef, useState } from 'react';
import { Heart, X, Sparkles, RotateCcw } from 'lucide-react';
import { convertedPrice, formatPrice } from '../lib/fashionApiService';

export default function Discover({t,items,currency,open,mark,save,tryOn}) {
  const [passed,setPassed] = useState([]);
  const [drag,setDrag] = useState({x:0,y:0});
  const origin = useRef(null);
  const item = items.find(product=>!passed.includes(product.id));
  function act(action) {
    if (!item) return;
    mark(item);
    if (action === 'try') { tryOn(item); return; }
    if (action === 'save') save(item);
    setPassed(current=>[...current,item.id]);
  }
  function release(event) {
    if (!origin.current) return;
    const x = event.clientX-origin.current.x, y = event.clientY-origin.current.y;
    origin.current = null; setDrag({x:0,y:0});
    if (y < -55 && Math.abs(y)>Math.abs(x)) act('try');
    else if (x>55) act('save');
    else if (x< -55) act('pass');
    else if (Math.abs(x)<8 && Math.abs(y)<8) open(item);
  }
  if (!item) return <div className="empty"><Sparkles/><h2>{t("Ya llegaste al final")}</h2><button className="secondary" onClick={()=>setPassed([])}><RotateCcw size={16}/> {t("Volver a explorar")}</button></div>;
  return <div className="swipe-area">
    <article className="swipe-card">
      <button className="swipe-image" aria-label={t('Ver ') + item.name} style={{transform:`translate(${drag.x*.45}px, ${drag.y*.42}px) rotate(${drag.x*.025}deg)`}}
        onKeyDown={event=>{ if(event.key==='ArrowLeft') act('pass'); if(event.key==='ArrowRight') act('save'); if(event.key==='ArrowUp') {event.preventDefault();act('try');} }}
        onClick={event=>{if(event.detail===0) open(item);}}
        onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);origin.current={x:event.clientX,y:event.clientY};}}
        onPointerMove={event=>{if(origin.current) setDrag({x:event.clientX-origin.current.x,y:event.clientY-origin.current.y});}}
        onPointerCancel={()=>{origin.current=null;setDrag({x:0,y:0});}} onPointerUp={release}>
        <img src={item.image} alt={item.name} draggable={false}/>
        {Math.abs(drag.x)>28 || drag.y < -28 ? <span className="swipe-hint">{drag.y < -28 && Math.abs(drag.y)>Math.abs(drag.x) ? t('Probar') : drag.x>0 ? t('Guardar') : t('Pasar')}</span> : null}
      </button>
      <div className="swipe-caption"><div className="brand">{item.brand}</div><h2>{item.name}</h2><strong>{formatPrice(convertedPrice(item.price,item.currency,currency),currency)} {currency}</strong></div>
    </article>
    <div className="swipe-actions">
      <button className="secondary" onClick={()=>act('pass')}><X size={18}/> {t("Pasar")}</button>
      <button className="primary" onClick={()=>act('try')}><Sparkles size={18}/> {t("Probar")}</button>
      <button className="secondary" onClick={()=>act('save')}><Heart size={18}/> {t("Guardar")}</button>
    </div>
    <p className="muted small">{t("Desliza a la izquierda para pasar, a la derecha para guardar o hacia arriba para probar.")}</p>
  </div>;
}
