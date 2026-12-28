/* CCC – Chick Chack Car: page behaviour (header, menu, hero video, reveal, live demo, contact form).
   The contact form saves to Firestore through fb.js (leads/<visitor uid>, one request per submit), the same
   mechanism the leads center (index.html#admin) reads. Success is shown only after the save really succeeded. */
(function(){
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA = '972545762802';
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- header + WhatsApp button ---------- */
  const hdr = $('#hdr'), hero = $('#top'), fab = $('#waFab');
  const onScroll = () => {
    const past = scrollY > (hero ? hero.offsetHeight - 80 : 40);
    hdr.classList.toggle('solid', past);
    fab.classList.toggle('on', scrollY > innerHeight * .8);
  };
  addEventListener('scroll', onScroll, {passive: true}); onScroll();

  /* ---------- mobile menu ---------- */
  const mb = $('#menuBtn');
  const setMenu = open => { document.body.classList.toggle('menu-open', open); mb.setAttribute('aria-expanded', String(open)); mb.setAttribute('aria-label', open ? 'סגירת תפריט' : 'פתיחת תפריט'); };
  mb.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('#mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 900) setMenu(false); });

  /* ---------- hero video: plays once, stops on the last shot (the poster) ---------- */
  const vid = $('#heroVid');
  if (vid && !reduce && !(navigator.connection && navigator.connection.saveData)){
    vid.src = matchMedia('(max-aspect-ratio: 1/1)').matches ? 'media/hero-portrait.mp4' : 'media/hero.mp4';
    vid.addEventListener('canplay', () => { vid.classList.add('on'); vid.play().catch(() => vid.classList.remove('on')); }, {once: true});
    vid.load();
  }

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px', threshold: .08}) : null;
  $$('.rv, #aboutImg').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  /* ---------- live demo: a fictional dealership ("Demo Motors"); every figure is an example ---------- */
  const DEMO = [
    {m: 'טויוטה', n: 'קורולה', img: 'toyota-corolla', y: 2022, km: 48000, p: 104900, fuel: 'היברידי', gear: 'אוטומט', hand: 1, cat: 'משפחתי'},
    {m: 'יונדאי', n: 'טוסון', img: 'hyundai-tucson', y: 2023, km: 31000, p: 152000, fuel: 'בנזין', gear: 'אוטומט', hand: 1, cat: 'SUV'},
    {m: 'מאזדה', n: 'CX-5', img: 'mazda-cx5', y: 2021, km: 67000, p: 118500, fuel: 'בנזין', gear: 'אוטומט', hand: 2, cat: 'SUV'},
    {m: 'קיה', n: 'ספורטאז\'', img: 'kia-sportage', y: 2023, km: 26000, p: 159900, fuel: 'היברידי', gear: 'אוטומט', hand: 1, cat: 'SUV'},
    {m: 'סקודה', n: 'אוקטביה', img: 'skoda-octavia', y: 2022, km: 54000, p: 109000, fuel: 'בנזין', gear: 'אוטומט', hand: 1, cat: 'משפחתי'},
    {m: 'ב.מ.וו', n: 'X1', img: 'bmw-x1', y: 2023, km: 22000, p: 214000, fuel: 'בנזין', gear: 'אוטומט', hand: 1, cat: 'יוקרה'},
    {m: 'פולקסווגן', n: 'גולף', img: 'vw-golf', y: 2021, km: 72000, p: 89900, fuel: 'בנזין', gear: 'אוטומט', hand: 2, cat: 'משפחתי'},
    {m: 'לקסוס', n: 'NX', img: 'lexus-nx', y: 2022, km: 39000, p: 239000, fuel: 'היברידי', gear: 'אוטומט', hand: 1, cat: 'יוקרה'}
  ];
  const nis = n => '₪' + n.toLocaleString('he-IL'), km = n => n.toLocaleString('he-IL') + ' ק"מ';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icWa = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>';
  const screen = $('#screen'), device = $('#device');
  const D = {cat: 'הכול', sort: 'new', car: -1};
  let toastT = 0;
  function toast(t){ const el = screen.querySelector('.dm-toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
  function list(){
    let L = DEMO.map((c, i) => Object.assign({i}, c)).filter(c => D.cat === 'הכול' || c.cat === D.cat);
    const by = {new: (a, b) => b.y - a.y || a.km - b.km, low: (a, b) => a.p - b.p, high: (a, b) => b.p - a.p, km: (a, b) => a.km - b.km}[D.sort];
    return L.sort(by);
  }
  function drawDemo(){
    const head = `<div class="dm-hdr"><button type="button" class="dm-logo" data-home aria-label="Demo Motors, לעמוד הראשי"><svg viewBox="0 0 26 26" aria-hidden="true"><rect x="1" y="1" width="24" height="24" rx="7" fill="#1d1d1f"/><path d="M7 17V9l6 5 6-5v8" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg><span class="ltr">DEMO MOTORS</span></button>
      <span class="dm-nav"><span>רכבים במלאי</span><span>מימון</span><span>טרייד-אין</span><span>צור קשר</span></span>
      <button type="button" class="dm-call" data-wa>דברו איתנו</button></div>`;
    const foot = `<div class="dm-foot"><span>Demo Motors · סוכנות פיקטיבית להמחשה</span><span>נבנה על ידי CCC</span></div><div class="dm-toast" role="status" aria-live="polite"></div>`;
    if (D.car >= 0){
      const c = DEMO[D.car];
      screen.innerHTML = head + `<div class="dm-car"><button type="button" class="dm-back" data-home>→ חזרה לכל הרכבים</button>
        <div class="dm-car-g"><div class="dm-car-img"><img src="media/demo/${c.img}.webp" alt="${esc(c.m + ' ' + c.n)}"></div>
        <div><span class="dm-meta">${esc(c.m)}</span><h4>${esc(c.n)} ${c.y}</h4><div class="dm-price">${nis(c.p)}</div>
        <div class="dm-spec"><div><small>שנת ייצור</small>${c.y}</div><div><small>קילומטראז'</small>${km(c.km)}</div><div><small>מנוע</small>${esc(c.fuel)}</div><div><small>תיבת הילוכים</small>${esc(c.gear)}</div><div><small>יד</small>${c.hand}</div><div><small>קטגוריה</small>${esc(c.cat)}</div></div>
        <button type="button" class="dm-wa2" data-wa="${D.car}">${icWa}שליחת הודעה ב-WhatsApp על הרכב</button></div></div></div>` + foot;
    } else {
      const L = list(), cats = ['הכול', 'SUV', 'משפחתי', 'יוקרה'];
      screen.innerHTML = head + `<div class="dm-hero"><h4>הרכב הבא שלכם מחכה כאן.</h4><p>מלאי מעודכן, מחירים שקופים ומענה מהיר.</p></div>
        <div class="dm-tools" role="group" aria-label="סינון">${cats.map(k => `<button type="button" class="dm-chip" data-cat="${k}" aria-pressed="${D.cat === k}">${k}</button>`).join('')}
        <select class="dm-sort" aria-label="מיון"><option value="new"${D.sort==='new'?' selected':''}>החדשים ביותר</option><option value="low"${D.sort==='low'?' selected':''}>מחיר: מהנמוך</option><option value="high"${D.sort==='high'?' selected':''}>מחיר: מהגבוה</option><option value="km"${D.sort==='km'?' selected':''}>קילומטראז' נמוך</option></select></div>
        <div class="dm-count">${L.length} רכבים במלאי</div>
        <div class="dm-grid">${L.map((c, k) => `<article class="dm-card" style="animation-delay:${k * 40}ms"><div class="dm-img"><img src="media/demo/${c.img}.webp" alt="${esc(c.m + ' ' + c.n)}" loading="lazy"></div>
          <div class="dm-body"><b>${esc(c.m)} ${esc(c.n)}</b><span class="dm-meta">${c.y} · ${km(c.km)} · ${esc(c.fuel)}</span><span class="dm-price">${nis(c.p)}</span>
          <div class="dm-acts"><button type="button" class="dm-view" data-car="${c.i}">לצפייה ברכב</button><button type="button" class="dm-wa" data-wa="${c.i}" aria-label="WhatsApp על ${esc(c.m + ' ' + c.n)}">${icWa}</button></div></div></article>`).join('')}</div>` + foot;
    }
  }
  if (screen){
    drawDemo();
    screen.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.cat){ D.cat = t.dataset.cat; drawDemo(); return; }
      if (t.dataset.car != null){ D.car = +t.dataset.car; drawDemo(); screen.scrollTop = 0; return; }
      if (t.hasAttribute('data-home')){ D.car = -1; drawDemo(); screen.scrollTop = 0; return; }
      if (t.hasAttribute('data-wa')){ const c = DEMO[+t.dataset.wa]; toast(c ? 'באתר אמיתי: נפתחת שיחת WhatsApp עם הסוכנות, עם פרטי ה' + c.m + ' ' + c.n + '.' : 'באתר אמיתי: נפתחת שיחת WhatsApp עם הסוכנות.'); }
    });
    screen.addEventListener('change', e => { if (e.target.matches('.dm-sort')){ D.sort = e.target.value; drawDemo(); } });
    $$('[data-dev]').forEach(b => b.addEventListener('click', () => {
      $$('[data-dev]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      device.classList.toggle('mobile', b.dataset.dev === 'mobile');
    }));
  }

  /* ---------- pricing buttons pick the package in the form ---------- */
  $$('[data-plan]').forEach(a => a.addEventListener('click', () => { const s = $('#fService'); if (s) s.value = a.dataset.plan; }));

  /* ---------- contact form: saved to Firestore (leads center) ---------- */
  const form = $('#leadForm'); if (!form) return;
  const msg = $('#formMsg'), send = $('#fSend');
  const phoneOk = v => /^0(5\d|[2-4]|[89]|7\d)\d{7}$/.test(v);
  function err(k, t){ const p = form.querySelector('[data-e="' + k + '"]'); if (p) p.textContent = t || ''; const i = {name:'#fName', agency:'#fAgency', phone:'#fPhone', stock:'#fStock', service:'#fService'}[k]; if (i) $(i).classList.toggle('bad', !!t); return !t; }
  form.addEventListener('input', e => { const k = {fName:'name', fAgency:'agency', fPhone:'phone', fStock:'stock', fService:'service', fOk:'ok'}[e.target.id] || (e.target.name === 'hasSite' ? 'hasSite' : ''); if (k) err(k, ''); });
  form.addEventListener('change', e => { if (e.target.name === 'hasSite') err('hasSite', ''); if (e.target.id === 'fOk') err('ok', ''); if (e.target.matches('select')) err(e.target.id === 'fStock' ? 'stock' : 'service', ''); });

  async function saveLead(a){
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = await user.id(); const ref = db.collection('leads').doc(id);
    const now = new Date().toISOString(), rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const detail = ('פנייה מסוכנות: ' + a.agency + ' · ' + a.service + ' · מלאי ' + a.stock + ' · אתר קיים: ' + a.hasSite).slice(0, 300);
    await db.runTransaction(async tx => {
      const ex = await tx.get(ref), cur = ex.exists ? (ex.data() || {}) : {};
      const rq = {rid, ts: now, src: 'agency', car: '', detail, name: a.name, phone: a.phone, city: '', status: 'new', note: '', unseen: true, agency: a};
      const history = (Array.isArray(cur.history) ? cur.history : []).concat([{ts: now, src: 'agency', car: '', detail}]).slice(-40);
      const data = {name: a.name, phone: a.phone, src: 'agency', ts: now, history, last: detail, unseen: true,
        reqs: (Array.isArray(cur.reqs) ? cur.reqs : []).concat([rq]).slice(-60)};
      if (ex.exists){ if (!cur.status || ['cold', 'lost', 'noans'].includes(cur.status)) data.status = 'new'; tx.update(ref, data); }
      else tx.set(ref, Object.assign({status: 'new', city: '', car: ''}, data));
    });
    // e-mail the owner (EmailJS, if set in fb.js); never blocks or fails the saved request
    try { const N = window.cccFb && cccFb.NOTIFY;
      if (N && N.publicKey && N.serviceId && N.templateId) fetch('https://api.emailjs.com/api/v1.0/email/send', {method: 'POST', headers: {'Content-Type': 'application/json'}, keepalive: true,
        body: JSON.stringify({service_id: N.serviceId, template_id: N.templateId, user_id: N.publicKey, template_params: {name: a.name, phone: a.phone, car: a.agency + ' · ' + a.service,
          type: 'פנייה מסוכנות (אתר CCC)', time: new Date().toLocaleString('he-IL'), link: 'https://www.chiccheckcar.co.il/index.html#admin'}})}).catch(() => {});
    } catch(e) {}
  }

  form.addEventListener('submit', async e => {
    e.preventDefault(); if (send.disabled) return;
    const v = id => $(id).value.trim();
    const a = {name: v('#fName').slice(0, 60), agency: v('#fAgency').slice(0, 80), phone: v('#fPhone').replace(/\D/g, '').replace(/^972/, '0'),
      stock: v('#fStock'), hasSite: (form.querySelector('[name=hasSite]:checked') || {}).value || '', service: v('#fService'), msg: v('#fMsg').slice(0, 1000)};
    const ok = [
      err('name', a.name.split(/\s+/).filter(Boolean).length >= 2 ? '' : 'כתבו שם פרטי ושם משפחה.'),
      err('agency', a.agency.length >= 2 ? '' : 'כתבו את שם הסוכנות.'),
      err('phone', phoneOk(a.phone) ? '' : 'הזינו מספר טלפון תקין, לדוגמה 0501234567.'),
      err('stock', a.stock ? '' : 'בחרו כמות רכבים.'),
      err('hasSite', a.hasSite ? '' : 'בחרו כן או לא.'),
      err('service', a.service ? '' : 'בחרו שירות.'),
      err('ok', $('#fOk').checked ? '' : 'צריך לאשר את מדיניות הפרטיות כדי לשלוח.')
    ].every(Boolean);
    if (!ok){ const f = form.querySelector('.err:not(:empty)'); const i = f && f.closest('.f').querySelector('input,select,textarea'); if (i) i.focus(); return; }
    send.disabled = true; send.textContent = 'שולחים…'; msg.textContent = '';
    try {
      await Promise.race([saveLead(a), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 15000))]);
      form.innerHTML = '<div class="form-done" role="status" tabindex="-1"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="none" stroke="#000" stroke-width="1.5"/><path d="m18 29 7 7 14-15" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        + '<h3>הפנייה התקבלה.</h3><p>תודה, ' + esc(a.name.split(/\s+/)[0]) + '. נחזור אליכם בהקדם למספר <span class="ltr">' + esc(a.phone) + '</span>.</p>'
        + '<a class="btn btn-l" href="https://wa.me/' + WA + '?text=' + encodeURIComponent('שלום, השארתי פרטים באתר CCC עבור ' + a.agency + '.') + '" target="_blank" rel="noopener">רוצים מענה מהיר? כתבו לנו ב-WhatsApp</a></div>';
      form.querySelector('.form-done').focus();
    } catch(x) {
      send.disabled = false; send.textContent = 'אני רוצה אתר לסוכנות שלי';
      const t = 'שלום, אני ' + a.name + ' מ' + a.agency + '.\nטלפון: ' + a.phone + '\nמלאי: ' + a.stock + '\nאתר קיים: ' + a.hasSite + '\nשירות: ' + a.service + (a.msg ? '\n' + a.msg : '');
      msg.innerHTML = 'הפנייה לא נשמרה בגלל תקלת חיבור. אפשר לנסות שוב, או <a href="https://wa.me/' + WA + '?text=' + encodeURIComponent(t) + '" target="_blank" rel="noopener">לשלוח את הפרטים ב-WhatsApp</a>.';
    }
  });
})();
