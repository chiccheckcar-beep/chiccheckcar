/* Live demo of a dealership website. "Demo Motors" is a FICTIONAL dealership: every car, price, year and km here is an
   example, and the pages that show it say so. It is not a CCC client.
   CCCDemo.mount(screenEl, {full}) — full: filters, gallery, contact view (the /demo page); otherwise a shorter version (home). */
(function(){
  const P = (document.querySelector('meta[name="ccc-root"]') || {}).content || '';
  const IMG = n => P + 'media/demo/' + n;
  const CARS = [
    {m: 'טויוטה', n: 'לנד קרוזר', y: 2024, km: 18000, p: 489000, fuel: 'דיזל', gear: 'אוטומט', hand: 1, cat: 'יוקרה', seats: 7, color: 'שחור',
      img: 'lc-1.webp', gal: ['lc-1.webp', 'lc-2.webp', 'lc-3.webp', 'lc-4.webp'], photo: true},
    {m: 'טויוטה', n: 'קורולה', y: 2022, km: 48000, p: 104900, fuel: 'היברידי', gear: 'אוטומט', hand: 1, cat: 'משפחתי', seats: 5, color: 'לבן', img: 'toyota-corolla.webp'},
    {m: 'יונדאי', n: 'טוסון', y: 2023, km: 31000, p: 152000, fuel: 'בנזין', gear: 'אוטומט', hand: 1, cat: 'SUV', seats: 5, color: 'לבן', img: 'hyundai-tucson.webp'},
    {m: 'מאזדה', n: 'CX-5', y: 2021, km: 67000, p: 118500, fuel: 'בנזין', gear: 'אוטומט', hand: 2, cat: 'SUV', seats: 5, color: 'לבן', img: 'mazda-cx5.webp'},
    {m: 'קיה', n: 'ספורטאז\'', y: 2023, km: 26000, p: 159900, fuel: 'היברידי', gear: 'אוטומט', hand: 1, cat: 'SUV', seats: 5, color: 'לבן', img: 'kia-sportage.webp'},
    {m: 'סקודה', n: 'אוקטביה', y: 2022, km: 54000, p: 109000, fuel: 'בנזין', gear: 'אוטומט', hand: 1, cat: 'משפחתי', seats: 5, color: 'לבן', img: 'skoda-octavia.webp'},
    {m: 'ב.מ.וו', n: 'X1', y: 2023, km: 22000, p: 214000, fuel: 'בנזין', gear: 'אוטומט', hand: 1, cat: 'יוקרה', seats: 5, color: 'לבן', img: 'bmw-x1.webp'},
    {m: 'פולקסווגן', n: 'גולף', y: 2021, km: 72000, p: 89900, fuel: 'בנזין', gear: 'אוטומט', hand: 2, cat: 'משפחתי', seats: 5, color: 'לבן', img: 'vw-golf.webp'},
    {m: 'לקסוס', n: 'NX', y: 2022, km: 39000, p: 239000, fuel: 'היברידי', gear: 'אוטומט', hand: 1, cat: 'יוקרה', seats: 5, color: 'לבן', img: 'lexus-nx.webp'}
  ];
  // a car with one studio photo gets a gallery of that photo and two close-ups of it
  CARS.forEach(c => { if (!c.gal) c.gal = [c.img, c.img + '#front', c.img + '#rear']; });
  const nis = n => '₪' + n.toLocaleString('he-IL'), km = n => n.toLocaleString('he-IL') + ' ק"מ';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const name = c => c.m + ' ' + c.n;
  const icWa = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>';
  const galImg = (g, cls) => { const [f, zoom] = g.split('#'); const st = zoom === 'front' ? 'object-fit:cover;object-position:15% 55%;transform:scale(1.6)' : zoom === 'rear' ? 'object-fit:cover;object-position:85% 55%;transform:scale(1.6)' : ''; return `<img src="${IMG(f)}" alt=""${cls ? ` class="${cls}"` : ''}${st ? ` style="${st}"` : ''}>`; };

  function mount(screen, opt){
    if (!screen) return;
    const full = !!(opt && opt.full);
    const S = {view: 'list', car: -1, cat: 'הכול', sort: 'new', make: '', max: '', year: '', g: 0};
    let toastT = 0;
    const toast = t => { const el = screen.querySelector('.dm-toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2800); };
    const list = () => CARS.map((c, i) => Object.assign({i}, c))
      .filter(c => (S.cat === 'הכול' || c.cat === S.cat) && (!S.make || c.m === S.make) && (!S.max || c.p <= +S.max) && (!S.year || c.y >= +S.year))
      .sort({new: (a, b) => b.y - a.y || a.km - b.km, low: (a, b) => a.p - b.p, high: (a, b) => b.p - a.p, km: (a, b) => a.km - b.km}[S.sort]);
    const head = () => `<div class="dm-hdr"><button type="button" class="dm-logo" data-go="list" aria-label="Demo Motors, לעמוד הראשי"><svg viewBox="0 0 26 26" aria-hidden="true"><rect x="1" y="1" width="24" height="24" rx="7" fill="#1d1d1f"/><path d="M7 17V9l6 5 6-5v8" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg><span class="ltr">DEMO MOTORS</span></button>
      <span class="dm-nav">${full ? '<button type="button" class="dm-chip" data-go="list">רכבים במלאי</button><button type="button" class="dm-chip" data-go="contact">צור קשר</button>' : ''}</span>
      <button type="button" class="dm-call" ${full ? 'data-go="contact"' : 'data-wa="-1"'}>דברו איתנו</button></div>`;
    const foot = `<div class="dm-foot"><span>Demo Motors · סוכנות פיקטיבית להמחשה בלבד</span><span>נבנה על ידי CCC</span></div><div class="dm-toast" role="status" aria-live="polite"></div>`;
    const sel = (k, label, opts) => `<select data-f="${k}" aria-label="${label}"><option value="">${label}</option>${opts.map(([v, t]) => `<option value="${v}"${String(S[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
    function draw(){
      let body = '';
      if (S.view === 'car'){
        const c = CARS[S.car], g = c.gal[S.g] || c.gal[0];
        body = `<div class="dm-car"><button type="button" class="dm-back" data-go="list">→ חזרה לכל הרכבים</button>
          <div class="dm-car-g"><div class="dm-gal"><div class="dm-gal-main">${galImg(g, c.photo ? 'cover' : '')}
            ${c.gal.length > 1 ? `<div class="dm-gal-nav"><button type="button" data-gal="prev" aria-label="התמונה הקודמת">›</button><button type="button" data-gal="next" aria-label="התמונה הבאה">‹</button></div>` : ''}</div>
            ${full ? `<div class="dm-thumbs" role="group" aria-label="גלריית תמונות">${c.gal.map((x, k) => `<button type="button" data-g="${k}" aria-current="${k === S.g}" aria-label="תמונה ${k + 1}">${galImg(x)}</button>`).join('')}</div>` : ''}</div>
          <div><span class="dm-meta">${esc(c.m)}</span><h4>${esc(c.n)} ${c.y}</h4><div class="dm-price">${nis(c.p)}</div>
          <div class="dm-spec"><div><small>שנת ייצור</small>${c.y}</div><div><small>קילומטראז'</small>${km(c.km)}</div><div><small>מנוע</small>${esc(c.fuel)}</div><div><small>תיבת הילוכים</small>${esc(c.gear)}</div><div><small>יד</small>${c.hand}</div><div><small>מושבים</small>${c.seats}</div></div>
          <div class="dm-acts2"><button type="button" class="dm-wa2" data-wa="${S.car}">${icWa}WhatsApp</button><button type="button" class="dm-call2" data-call>חיוג לסוכנות</button></div>
          ${full ? `<form class="dm-form" data-lead><b>מעוניינים ברכב? השאירו פרטים</b><input aria-label="שם מלא" placeholder="שם מלא"><input aria-label="טלפון" placeholder="טלפון" inputmode="tel" dir="ltr"><button type="submit">שליחת פרטים לסוכנות</button></form>` : ''}
          </div></div></div>`;
      } else if (S.view === 'contact'){
        body = `<div class="dm-car"><button type="button" class="dm-back" data-go="list">→ חזרה לכל הרכבים</button><h4>צרו קשר עם Demo Motors</h4><p class="dm-meta">כאן מופיעים הטלפון, הכתובת, שעות הפעילות וטופס פנייה של הסוכנות.</p>
          <form class="dm-form" data-lead><input aria-label="שם מלא" placeholder="שם מלא"><input aria-label="טלפון" placeholder="טלפון" inputmode="tel" dir="ltr"><input aria-label="באיזה רכב אתם מתעניינים?" placeholder="באיזה רכב אתם מתעניינים?"><button type="submit">שליחה</button></form>
          <div class="dm-acts2" style="margin-top:10px"><button type="button" class="dm-wa2" data-wa="-1">${icWa}WhatsApp</button><button type="button" class="dm-call2" data-call>חיוג לסוכנות</button></div></div>`;
      } else {
        const L = list(), cats = ['הכול', 'SUV', 'משפחתי', 'יוקרה'], makes = [...new Set(CARS.map(c => c.m))];
        body = `<div class="dm-hero"><h4>הרכב הבא שלכם מחכה כאן.</h4><p>מלאי מעודכן, מחירים שקופים ומענה מהיר.</p></div>
          <div class="dm-tools" role="group" aria-label="סינון לפי קטגוריה">${cats.map(k => `<button type="button" class="dm-chip" data-cat="${k}" aria-pressed="${S.cat === k}">${k}</button>`).join('')}
          <select class="dm-sort" data-f="sort" aria-label="מיון"><option value="new"${S.sort==='new'?' selected':''}>החדשים ביותר</option><option value="low"${S.sort==='low'?' selected':''}>מחיר: מהנמוך</option><option value="high"${S.sort==='high'?' selected':''}>מחיר: מהגבוה</option><option value="km"${S.sort==='km'?' selected':''}>קילומטראז' נמוך</option></select></div>
          ${full ? `<div class="dm-filters">${sel('make', 'כל היצרנים', makes.map(m => [m, m]))}${sel('max', 'כל המחירים', [[100000, 'עד ₪100,000'], [150000, 'עד ₪150,000'], [250000, 'עד ₪250,000']])}${sel('year', 'כל השנים', [[2022, 'משנת 2022'], [2023, 'משנת 2023'], [2024, 'משנת 2024']])}<button type="button" class="dm-chip" data-reset>ניקוי סינון</button></div>` : ''}
          <div class="dm-count">${L.length} רכבים במלאי</div>
          ${L.length ? `<div class="dm-grid">${L.slice(0, full ? 99 : 6).map((c, k) => `<article class="dm-card" style="animation-delay:${k * 40}ms"><div class="dm-img">${c.photo ? `<img src="${IMG(c.img)}" alt="${esc(name(c))}" loading="lazy" style="object-fit:cover;width:calc(100% + 28px);height:calc(100% + 20px);margin:-10px -14px">` : `<img src="${IMG(c.img)}" alt="${esc(name(c))}" loading="lazy">`}</div>
            <div class="dm-body"><b>${esc(name(c))}</b><span class="dm-meta">${c.y} · ${km(c.km)} · ${esc(c.fuel)}</span><span class="dm-price">${nis(c.p)}</span>
            <div class="dm-acts"><button type="button" class="dm-view" data-car="${c.i}">לצפייה ברכב</button><button type="button" class="dm-wa" data-wa="${c.i}" aria-label="WhatsApp על ${esc(name(c))}">${icWa}</button></div></div></article>`).join('')}</div>` : '<p class="dm-empty">אין רכבים שמתאימים לסינון. נסו לשנות את הבחירה.</p>'}`;
      }
      screen.innerHTML = head() + body + foot;
    }
    const go = (view, car) => { S.view = view; if (car != null){ S.car = car; S.g = 0; } draw(); screen.scrollTop = 0; };
    screen.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t || t.type === 'submit') return;
      if (t.dataset.go) return go(t.dataset.go);
      if (t.dataset.cat){ S.cat = t.dataset.cat; return draw(); }
      if (t.hasAttribute('data-reset')){ Object.assign(S, {cat: 'הכול', make: '', max: '', year: ''}); return draw(); }
      if (t.dataset.car != null) return go('car', +t.dataset.car);
      if (t.dataset.g != null){ S.g = +t.dataset.g; return draw(); }
      if (t.dataset.gal){ const n = CARS[S.car].gal.length; S.g = (S.g + (t.dataset.gal === 'next' ? 1 : n - 1)) % n; return draw(); }
      if (t.dataset.wa != null){ const c = CARS[+t.dataset.wa]; return toast('באתר אמיתי: נפתחת שיחת WhatsApp עם הסוכנות' + (c ? ', עם פרטי ה' + name(c) : '') + '.'); }
      if (t.hasAttribute('data-call')) return toast('באתר אמיתי: הלחיצה מחייגת לסוכנות.');
    });
    screen.addEventListener('change', e => { const k = e.target.dataset.f; if (k){ S[k] = e.target.value; draw(); } });
    screen.addEventListener('submit', e => { if (e.target.matches('[data-lead]')){ e.preventDefault(); toast('בהדגמה הטופס לא נשלח. באתר אמיתי הפרטים נשמרים במערכת הפניות של הסוכנות.'); } });
    draw();
  }
  window.CCCDemo = {mount};
  document.querySelectorAll('[data-demo]').forEach(el => mount(el, {full: el.dataset.demo === 'full'}));
  // desktop / mobile switch
  document.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => {
    const box = b.closest('[data-demo-wrap]') || document;
    box.querySelectorAll('[data-dev]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const d = box.querySelector('.device'); if (d) d.classList.toggle('mobile', b.dataset.dev === 'mobile');
  }));
})();
