/* CCC – Chick Chack Car: behaviour shared by every page (header, menu, hero video, reveal, contact form).
   The contact form (contact/ page) saves to Firestore through fb.js: leads/<visitor uid>, one request per submit,
   the same data the leads center (index.html#admin) reads. Success is shown only after the save really succeeded. */
(function(){
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA = '972545762802';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- header (transparent over the home hero) + WhatsApp button ---------- */
  const hdr = $('#hdr'), hero = $('.hero'), fab = $('#waFab');
  const onScroll = () => {
    if (hdr) hdr.classList.toggle('solid', !hero || scrollY > hero.offsetHeight - 80);
    if (fab) fab.classList.toggle('on', scrollY > (hero ? innerHeight * .8 : 200));
  };
  addEventListener('scroll', onScroll, {passive: true}); onScroll();

  /* ---------- mobile menu ---------- */
  const mb = $('#menuBtn');
  const setMenu = open => { document.body.classList.toggle('menu-open', open); if (mb){ mb.setAttribute('aria-expanded', String(open)); mb.setAttribute('aria-label', open ? 'סגירת תפריט' : 'פתיחת תפריט'); } };
  if (mb) mb.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('#mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 1080) setMenu(false); });

  /* ---------- home hero video: plays once, stops on the last shot (the poster) ---------- */
  const vid = $('#heroVid');
  if (vid && !reduce && !(navigator.connection && navigator.connection.saveData)){
    vid.src = vid.dataset[matchMedia('(max-aspect-ratio: 1/1)').matches ? 'portrait' : 'wide'];
    vid.addEventListener('canplay', () => { vid.classList.add('on'); vid.play().catch(() => vid.classList.remove('on')); }, {once: true});
    vid.load();
  }

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px', threshold: .08}) : null;
  $$('.rv, #aboutImg').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  /* ---------- FAQ: one answer open at a time ---------- */
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('.faq details[open]').forEach(o => { if (o !== d) o.open = false; }); }));
  if (location.hash && $('.faq')){ const d = document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true; }

  /* ---------- contact form ---------- */
  const form = $('#leadForm'); if (!form) return;
  const msg = $('#formMsg'), send = $('#fSend');
  // a package or service chosen on another page arrives as ?service=...
  try { const want = new URLSearchParams(location.search).get('service'); const s = $('#fService');
    if (want && s && [...s.options].some(o => o.value === want)) s.value = want; } catch(e) {}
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
    // e-mail the owner (EmailJS, set in fb.js); never blocks or fails the saved request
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

/* demo frame: desktop / mobile switch */
document.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => {
  const box = b.closest('[data-demo-wrap]') || document;
  box.querySelectorAll('[data-dev]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  const d = box.querySelector('.device'); if (d) d.classList.toggle('mobile', b.dataset.dev === 'mobile');
}));

/* scrollable nav bar: bring the current page into view */
(function(){ const a = document.querySelector('.subnav [aria-current="page"]'); if (a) a.scrollIntoView({block: 'nearest', inline: 'center'}); })();
