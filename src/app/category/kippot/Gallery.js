'use client';

import { useEffect, useRef, useState } from 'react';
import s from './gallery.module.css';

const models = [
  [9,'שחורה עם דגל משיח'], [22,'בורדו עם בית 770'], [3,'סרוגה בכחול ולבן'], [18,'בצבע זית עם כתר',21],
  [15,'בז׳ עם בית 770'], [17,'כחולה עם בית 770'], [14,'בורדו עם דגל משיח'], [19,'אפורה עם כתר',20],
  [10,'בורדו עם סמל צבאות השם'], [13,'כחולה עם סמל צבאות השם'], [11,'כהה עם רקמה בתכלת'], [12,'כהה עם דגל משיח'],
  [16,'שחורה עם בית 770'], [23,'חומה עם כיתוב זהוב'], [4,'שחורה חלקה'], [1,'לבנה חלקה'],
  [2,'סרוגה לבנה מעוטרת'], [5,'סרוגה בפסים צבעוניים'], [6,'סרוגה שחורה'], [7,'סרוגה שחורה עם שוליים לבנים'], [8,'סרוגה לבנה']
].map(([id,alt,side])=>({id,alt:'כיפה '+alt,side,code:'K'+String(id).padStart(3,'0')}));
const path = '/catalog/kippot/';

export default function Gallery(){
  const dialog = useRef(null);
  const touch = useRef(null);
  const [index,setIndex] = useState(-1);
  const [original,setOriginal] = useState(false);
  const [side,setSide] = useState(false);
  const item = models[index];

  useEffect(()=>{
    function read(){
      const code = new URLSearchParams(location.search).get('model');
      setIndex(models.findIndex(m=>m.code===code));
      setSide(false);
    }
    read();
    window.addEventListener('popstate',read);
    return ()=>window.removeEventListener('popstate',read);
  },[]);
  useEffect(()=>{
    if(item) dialog.current.showModal();
    else dialog.current.close();
  },[item]);

  function select(i){
    const url = new URL(location.href);
    if(i<0) url.searchParams.delete('model');
    else url.searchParams.set('model',models[i].code);
    history.replaceState(history.state,'',url);
    setIndex(i);
    setSide(false);
    if(i<0) setOriginal(false);
  }
  const step = delta=>select((index+delta+models.length)%models.length);
  const message = item && `שלום, אשמח לברר מחיר וזמינות של כיפה מדגם ${item.code}\nhttps://www.chabadmaskit.org.il/category/kippot?model=${item.code}`;
  return <>
    <div className={s.grid}>{models.map((m,i)=>
      <button key={m.code} onClick={()=>select(i)} aria-label={m.alt+' '+m.code}>
        <img loading={i<4?'eager':'lazy'} src={path+m.id+'.webp'} alt={m.alt}/>
      </button>)}</div>
    <dialog ref={dialog} className={s.box} aria-label="תצוגת כיפה"
      onCancel={e=>{e.preventDefault();select(-1)}}
      onClick={e=>{if(e.target===dialog.current)select(-1)}}
      onKeyDown={e=>{if(e.key==='ArrowLeft')step(1);if(e.key==='ArrowRight')step(-1)}}>
      {item && <section>
        <header className={s.row}><strong aria-live="polite">דגם {item.code}</strong>
          <button aria-label="סגירה" onClick={()=>select(-1)}>×</button></header>
        <img key={item.code} className={s.photo} alt={item.alt}
          src={path+(side?item.side:item.id)+(original?'.jpg':'.webp')}
          onTouchStart={e=>{touch.current=e.touches[0]}}
          onTouchEnd={e=>{
            if(!touch.current)return;
            const point=e.changedTouches[0], dx=point.clientX-touch.current.clientX;
            if(Math.abs(dx)>Math.max(45,Math.abs(point.clientY-touch.current.clientY)))step(dx>0?1:-1);
            touch.current=null;
          }}/>
        <div className={s.row}>
          <button aria-label="לדגם הקודם" onClick={()=>step(-1)}>→</button>
          <button onClick={()=>setOriginal(!original)}>{original?'רקע לבן':'צילום מקורי'}</button>
          {item.side && <button onClick={()=>setSide(!side)}>זווית נוספת</button>}
          <button aria-label="לדגם הבא" onClick={()=>step(1)}>←</button>
        </div>
        <a target="_blank" rel="noopener noreferrer" href={'https://wa.me/972522523430?text='+encodeURIComponent(message)}>לבירור בוואטסאפ</a>
      </section>}
    </dialog>
  </>;
}
