import Link from 'next/link';
import { garments, sections } from '@/lib/garments';
import { origin } from '@/lib/seo';
import s from './Garments.module.css';

function Frame({category, children}) {
  return <main className={s.page} dir="rtl">
    <nav aria-label="קטגוריות בחנות">
      <Link href="/category/store">חנות חב״ד</Link>
      {Object.entries(sections).map(([slug,name]) =>
        <Link key={slug} aria-current={category === slug ? 'true' : undefined} href={'/category/'+slug}>{name}</Link>)}
    </nav>
    {children}
  </main>;
}

export function GarmentList({category}) {
  return <Frame category={category}>
    <h1>{sections[category]}</h1>
    <p>התמונות להמחשה בלבד · לחצו על דגם לפרטים ולבירור זמינות</p>
    <div className={s.grid}>
      {garments.filter(p => p.category === category).map(p =>
        <Link key={p.code} className={s.card} href={'/shop/'+p.code}>
          <img src={p.image} alt={p.title}/>
          <small>{p.brand}</small><strong>{p.title}</strong>
          <span>לפרטי המוצר ←</span>
        </Link>)}
    </div>
  </Frame>;
}

export function GarmentDetail({product:p}) {
  const message = 'שלום, אשמח לברר מחיר וזמינות של '+p.title+' מתוצרת '+p.brand+' ('+p.code+')\n'+origin+'/shop/'+p.code;
  return <Frame category={p.category}>
    <article>
      <img src={p.image} alt={p.title}/>
      <div>
        <small>{p.brand} · דגם {p.code}</small>
        <h1>{p.title}</h1>
        <p>{p.description}</p>
        {p.sizes && <p><strong>מידות לבירור </strong><bdi>{p.sizes}</bdi></p>}
        <small>התמונה להמחשה בלבד. פרטי הדגם עשויים להשתנות.</small>
        <a className={s.wa} target="_blank" rel="noopener noreferrer" href={'https://wa.me/972522523430?text='+encodeURIComponent(message)}>לבירור בוואטסאפ ↖</a>
        <small>משכית 22, הרצליה פיתוח</small>
        <Link className={s.back} href={'/category/'+p.category}>→ חזרה לכל ה{sections[p.category]}</Link>
      </div>
    </article>
  </Frame>;
}
